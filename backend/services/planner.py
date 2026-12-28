import math

from .demo import demo
from .risk import risk, rank, summarize
from .routing import locate, routes_between
from .weather import forecasts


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
