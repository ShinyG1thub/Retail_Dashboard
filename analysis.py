"""Reproducible analysis for the supplied BOT retail-index snapshot."""
from pathlib import Path
import json
import hashlib
import pandas as pd
import numpy as np

SOURCE_URL = 'https://app.bot.or.th/BTWS_STAT/statistics/BOTWEBSTAT.aspx?language=ENG&reportID=991'
METADATA_URL = 'https://app.bot.or.th/BTWS_STAT/statistics/DownloadFile.aspx?file=EC_EI_032_S3_ENG.PDF'
SERIES = [35, 23]

def prepare(path):
    df = pd.read_csv(path, dtype={'tsic_code': 'string'})
    required = ['series_no','level','tsic_code','series_name','year','month','date','index_2019_100','status']
    if list(df.columns) != required:
        raise ValueError('Unexpected schema: check the original CSV columns.')
    for c in ['series_no','level','year','month','index_2019_100']:
        df[c] = pd.to_numeric(df[c], errors='raise')
    df['date'] = pd.to_datetime(df['date'], format='%Y-%m-%d', errors='raise')
    if df.drop(columns='tsic_code').isna().any().any():
        raise ValueError('Missing required values: review before analysis; no imputation is performed.')
    if df.duplicated(['series_no','date']).any():
        raise ValueError('Duplicate series-month keys: review; do not silently discard.')
    if not ((df.date.dt.year == df.year) & (df.date.dt.month == df.month) & (df.date.dt.day == 1)).all():
        raise ValueError('Date columns disagree.')
    if df['index_2019_100'].lt(0).any():
        raise ValueError('Negative index found; investigate before analysis.')
    if not set(df.status).issubset({'revised','estimate'}):
        raise ValueError('Unknown data status.')
    expected = pd.date_range(df.date.min(), df.date.max(), freq='MS')
    for sid, g in df.groupby('series_no'):
        if not g.date.sort_values().reset_index(drop=True).equals(pd.Series(expected)):
            raise ValueError(f'Missing months in series {sid}.')
        if g.series_name.nunique() != 1:
            raise ValueError(f'Inconsistent label in series {sid}.')
    df = df.sort_values(['series_no','date']).reset_index(drop=True)
    selected = df[df.series_no.isin(SERIES)].copy()
    wide = selected.pivot(index='date', columns='series_no', values='index_2019_100')[SERIES]
    if wide.empty or wide.isna().any().any():
        raise ValueError('The two target series must cover the same months.')
    if not wide.gt(0).all().all():
        raise ValueError('A selected series has a zero denominator; review before calculating MoM.')
    audit = {
        'rows': len(df), 'series': int(df.series_no.nunique()), 'months_per_series':len(expected),
        'selected_rows':len(selected),'start':str(df.date.min().date()),'end':str(df.date.max().date()),
        'duplicate_keys':0, 'missing_required_values':0, 'missing_tsic_code':int(df.tsic_code.isna().sum()),
        'status_counts':df.status.value_counts().to_dict(), 'rows_removed_during_cleaning':0,
        'zero_indices_all_series':int(df.index_2019_100.eq(0).sum()),
        'rows_outside_business_scope':int(len(df)-len(selected)),
        'input_sha256':hashlib.sha256(Path(path).read_bytes()).hexdigest(),
        'note':'Source values preserved. Blank classification codes on aggregate series are retained. CSV text was read from the attached file; byte encoding or line endings may differ from the original upload.'
    }
    return df, selected, wide, audit

def summarize(wide, end=None):
    sample = wide.loc[:end] if end is not None else wide
    base = wide.loc['2019'].mean()
    if len(wide.loc['2019']) != 12 or len(sample) < 12:
        raise ValueError('Need a complete 2019 base year and at least 12 analysis months.')
    latest = sample.tail(12)
    mom = sample.pct_change(fill_method=None).mul(100).iloc[1:]
    out = pd.DataFrame({'base_2019_mean':base, 'latest_12m_mean':latest.mean(),
                        'growth_vs_2019_pct':(latest.mean()/base-1)*100,
                        'mom_population_sd_pp':mom.std(ddof=0),
                        'monthly_observations':len(sample),'mom_observations':len(mom)})
    out.index.name = 'series_no'
    return out, mom

def run(input_path, output_dir='outputs'):
    out=Path(output_dir); out.mkdir(exist_ok=True,parents=True)
    df, selected, wide, audit = prepare(input_path)
    metrics,mom=summarize(wide)
    non_est_dates=selected.groupby('date').status.apply(lambda x: not x.eq('estimate').any())
    no_est_end=non_est_dates[non_est_dates].index.max()
    sensitivity,_=summarize(wide,no_est_end)
    df.to_csv(out/'retail_index_clean.csv',index=False,encoding='utf-8-sig',date_format='%Y-%m-%d')
    selected.to_csv(out/'retail_selected.csv',index=False,encoding='utf-8-sig',date_format='%Y-%m-%d')
    metrics.to_csv(out/'summary_metrics.csv',encoding='utf-8-sig')
    sensitivity.to_csv(out/'sensitivity_without_estimate.csv',encoding='utf-8-sig')
    mom.to_csv(out/'monthly_changes.csv',encoding='utf-8-sig')
    (out/'data_quality.json').write_text(json.dumps(audit,ensure_ascii=False,indent=2),encoding='utf-8')
    records=[{'date':d.strftime('%Y-%m-%d'),'online':float(r[35]),'stores':float(r[23])} for d,r in wide.iterrows()]
    template=(Path(__file__).parent/'dashboard_template.html').read_text(encoding='utf-8')
    (out/'dashboard.html').write_text(template.replace('__DATA__',json.dumps(records)),encoding='utf-8')
    from reportlab.graphics.charts.barcharts import VerticalBarChart
    from reportlab.graphics.shapes import Drawing, String
    from reportlab.graphics import renderSVG
    drawing=Drawing(680,270)
    chart=VerticalBarChart(); chart.x=65;chart.y=45;chart.width=560;chart.height=185
    chart.valueAxis.valueMin=0
    chart.data=[metrics.loc[SERIES,'growth_vs_2019_pct'].tolist()]
    chart.categoryAxis.categoryNames=['Mail order / Internet','Department / General stores']
    drawing.add(chart);drawing.add(String(65,250,'Growth vs 2019 (%)',fontSize=14))
    drawing.add(String(65,15,'Source: Bank of Thailand, EC_EI_032_S3; supplied CSV snapshot.',fontSize=9))
    renderSVG.drawToFile(drawing,str(out/'before_default.svg'))
    return df, selected, wide, audit, metrics, sensitivity

if __name__=='__main__':
    import argparse
    p=argparse.ArgumentParser();p.add_argument('csv');p.add_argument('--out',default='outputs');a=p.parse_args()
    *_,audit,metrics,sensitivity=run(a.csv,a.out)
    print(json.dumps(audit,ensure_ascii=False,indent=2));print(metrics.round(4));print(sensitivity.round(4))
