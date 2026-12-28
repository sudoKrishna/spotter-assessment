from unittest import TestCase
from unittest.mock import patch

from backend.services.risk import risk, rank, summarize
from backend.services.routing import sample
from backend.services.weather import forecasts
from backend.services.planner import plan


class EngineTests(TestCase):
    def test_boundaries(self):
        for axis, thresholds in enumerate([[25,35,45,55],[.1,.25,.5,1.0001],[.5,1,2,3.0001]]):
            for level, threshold in enumerate(thresholds,1):
                args = [0,0,0,0]
                args[axis] = threshold
                self.assertEqual(risk(*args), level)
                args[axis] -= .0001
                self.assertEqual(risk(*args), level-1)

    def test_load(self):
        for wind, load, level in [(45,30000,3),(45,30001,4),(35,40000,2),(35,40001,3),(55,0,4)]:
            self.assertEqual(risk(wind,0,0,load),level)

    def test_segment_speed_and_partial_interval(self):
        r = sample([[0,0],[1,0],[2,0]],[(8046.72,600),(32186.88,1200)],10)
        self.assertEqual([round(p['seconds']) for p in r['points']],[0,900,1500,1800])
        for p,v in zip(r['points'],[0,1,1,3]):
            p['risk']=v
        summarize(r)
        self.assertAlmostEqual(r['exposure'][3],5)
        self.assertAlmostEqual(r['average'],1.4)

    def test_priority(self):
        def route(block,severe,high,avg,time):
            return dict(exposure=[0,0,high,severe,block],worst=4 if block else 3,average=avg,seconds=time)
        expected=[route(0,1,2,1,30),route(0,1,2,1,40),route(0,1,2,2,10),
                  route(0,1,3,1,10),route(0,2,0,1,10),route(1,0,0,0,1)]
        routes=expected[::-1]
        self.assertTrue(rank(routes))
        self.assertEqual(routes,expected)
        self.assertFalse(rank(routes[-1:]))

    @patch('backend.services.weather.fetch')
    def test_weather_at_eta(self,fetch):
        fetch.return_value={'hourly':dict(time=list(range(0,51*3600,3600)),wind_speed_10m=list(range(51)),
                                          rain=[.1]*51,showers=[.2]*51,snowfall=[0]*51)}
        p=dict(xy=[0,0],seconds=1800)
        forecasts([p],0)
        self.assertEqual(p['weather'][0],.5)
        self.assertAlmostEqual(p['weather'][1],.3)
        self.assertEqual(p['hours'][-1][0],48)

    def test_spacing(self):
        for step in [10,25,50]:
            data=plan('','',0,32000,step,True)
            self.assertEqual(len(data['routes']),3)
            for r in data['routes']:
                self.assertEqual(r['points'][1]['mile'],step)
                self.assertAlmostEqual(sum(r['exposure']),r['miles'])
