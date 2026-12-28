from functools import lru_cache
from itertools import pairwise

import requests

from .client import fetch


MILE = 1609.344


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
