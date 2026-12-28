from itertools import pairwise


def risk(wind, rain, snow, load):
    if wind >= 55 or (wind >= 45 and load > 30000) or rain > 1 or snow > 3:
        return 4
    if wind >= 45 or (wind >= 35 and load > 40000) or rain >= .5 or snow >= 2:
        return 3
    if wind >= 35 or rain >= .25 or snow >= 1:
        return 2
    return int(wind >= 25 or rain >= .1 or snow >= .5)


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
