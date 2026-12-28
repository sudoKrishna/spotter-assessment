import math
from datetime import datetime, timezone

from .client import fetch


def forecasts(points, start):
    end = start + max(48*3600,max(p['seconds'] for p in points))
    def date(t):
        return datetime.fromtimestamp(t,timezone.utc).date().isoformat()
    for i in range(0,len(points),40):
        batch = points[i:i+40]
        def axis(j):
            return ','.join(f"{p['xy'][j]:.5f}" for p in batch)
        names = ['wind_speed_10m','rain','showers','snowfall']
        data = fetch('https://api.open-meteo.com/v1/forecast',latitude=axis(1),longitude=axis(0),
                     hourly=','.join(names),wind_speed_unit='mph',precipitation_unit='inch',
                     start_date=date(start), end_date=date(end+3600), timeformat='unixtime')
        for p,item in zip(batch,data if isinstance(data,list) else [data],strict=True):
            h = item['hourly']
            def at(t):
                j = math.floor(t/3600)*3600
                k = h['time'].index(j)
                f = (t-j)/3600
                w,r,s,n = [h[name][k]*(1-f)+h[name][k+1]*f for name in names]
                return w,r+s,n
            p['weather'] = at(start+p['seconds'])
            p['hours'] = [at(start+j*3600) for j in range(49)]
