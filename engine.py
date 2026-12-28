import math
from datetime import datetime, timezone
from itertools import pairwise
from functools import lru_cache

import requests

MILE = 1609.344


def risk(wind, rain, snow, load):
    if wind >= 55 or (wind >= 45 and load > 30000) or rain > 1 or snow > 3:
        return 4
    if wind >= 45 or (wind >= 35 and load > 40000) or rain >= .5 or snow >= 2:
        return 3
    if wind >= 35 or rain >= .25 or snow >= 1:
        return 2
    return int(wind >= 25 or rain >= .1 or snow >= .5)


def sample(line, segments, interval):
    distance = elapsed = target = 0
    points = []
    for (a, b), (meters, seconds) in zip(pairwise(line), segments, strict=True):
        length = meters / MILE
        while length and target < distance + length:
            ratio = (target - distance) / length
            xy = [x+(y-x)*ratio for x,y in zip(a,b)]
            points.append(dict(xy=xy, mile=target, seconds=elapsed+seconds*ratio))
            target += interval
        distance += length
        elapsed += seconds
    if distance < .01:
        raise ValueError("Choose different endpoints.")
    points.append(dict(xy=line[-1], mile=distance, seconds=elapsed))
    return dict(line=line, points=points, miles=distance, seconds=elapsed)


def summarize(route):
    miles = [0.] * 5
    for a,b in pairwise(route['points']):
        miles[max(a['risk'], b['risk'])] += b['mile'] - a['mile']
    route.update(exposure=miles, worst=max(p['risk'] for p in route['points']),
                 average=sum(i*n for i,n in enumerate(miles))/route['miles'])


def rank(routes):
    def key(r):
        m = r['exposure']
        return (r['worst']==4, m[4], m[3], m[2], r['average'], r['seconds'])
    routes.sort(key=key)
    return routes[0]['worst'] < 4


def fetch(url, **params):
    response = requests.get(url, params=params, timeout=12, headers={'User-Agent':'HaulcastTripPlanner/1.0'})
    response.raise_for_status()
    return response.json()


@lru_cache(maxsize=256)
def locate(name):
    results = fetch('https://photon.komoot.io/api/', q=name, limit=1)['features']
    if not results:
        raise ValueError("Location not found. Include a state or country.")
    return results[0]['geometry']['coordinates']


def road(coords, alternatives=0):
    path = ';'.join(f'{x},{y}' for x,y in coords)
    data = fetch('https://router.project-osrm.org/route/v1/driving/'+path,
                 alternatives=alternatives or 'false', overview='full',
                 annotations='distance,duration', geometries='geojson')
    return data['routes']


def routes_between(a,b,step):
    candidates = road([a,b],3)
    x,y = a
    dx,dy = b[0]-x,b[1]-y
    result = []
    for offset in (0,.16,-.16,.29,-.29):
        if offset:
            via = [x+dx/2-dy*offset,y+dy/2+dx*offset]
            try:
                candidates = road([a,via,b])
            except requests.HTTPError:
                continue
        for route in candidates:
            line = route['geometry']['coordinates']
            if any(line == r['line'] for r in result):
                continue
            segments = []
            for leg in route['legs']:
                ann = leg['annotation']
                segments.extend(zip(ann['distance'],ann['duration'],strict=True))
            result.append(sample(line,segments,step))
            if len(result)==3:
                return result
    raise ValueError("Could not find three distinct paths. Try different endpoints.")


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


def demo(step):
    paths = [
        [(-87.63,41.88),(-87.59,41.70),(-87.32,41.58),(-86.76,41.76),(-86.46,42.1),(-85.59,42.24),(-85.18,42.28),(-84.41,42.27),(-83.74,42.24),(-83.05,42.33)],
        [(-87.63,41.88),(-87.6,41.65),(-87.34,41.57),(-86.26,41.73),(-85.1,41.75),(-84.99,42.26),(-84.42,42.26),(-83.73,42.25),(-83.05,42.33)],
        [(-87.63,41.88),(-87.57,41.57),(-86.3,41.7),(-85.2,41.72),(-84.47,41.61),(-83.59,41.58),(-83.33,41.92),(-83.05,42.33)]]
    routes = []
    for line,speed in zip(paths,[59,62,57]):
        lengths = [math.hypot((x-u)*52,(y-v)*69)*1.09 for (x,y),(u,v) in pairwise(line)]
        r = sample(line,[(d*MILE,d/speed*3600) for d in lengths],step)
        for p in r['points']:
            x,y = p['xy']
            def storm(t):
                return (14+31*math.exp(-((x+85.1-.07*t)/1.1)**2-((y-41.54)/.54)**2),0.04,0)
            p['weather'] = storm(p['seconds']/3600)
            p['hours'] = [storm(i) for i in range(49)]
        routes.append(r)
    return routes


def plan(origin,destination,start,load,step,example=False):
    if step not in (10,25,50) or not 0 <= load < 1000000 or not math.isfinite(start):
        raise ValueError("Check trip inputs.")
    if example:
        routes = demo(step)
    else:
        routes = routes_between(locate(origin),locate(destination),step)
        forecasts([p for r in routes for p in r['points']], start)
    for route in routes:
        for p in route['points']:
            p['risk'] = risk(*p['weather'],load)
            p['hours'] = [risk(*w,load) for w in p['hours']]
        summarize(route)
    return dict(recommended=rank(routes),routes=routes)
