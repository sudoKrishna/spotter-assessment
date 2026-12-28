import math
from itertools import pairwise

from .routing import MILE, sample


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
