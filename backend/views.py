import time

import requests
from django.conf import settings
from django.http import JsonResponse, FileResponse

from .services.planner import plan


def index(request):
    return FileResponse(open(settings.DIST / "index.html", "rb"))


def api(request):
    q = request.GET
    try:
        start = float(q['start'])
        if not time.time()-900 < start < time.time()+12*86400:
            raise ValueError("Choose a departure within the next 12 days.")
        result = plan(q['origin'],q['destination'],start,float(q['load']),int(q['step']),q.get('demo')=='true')
        return JsonResponse(result)
    except requests.RequestException:
        return JsonResponse(dict(error='Location, route or weather service unavailable. Check locations and retry.'),status=502)
    except (KeyError,TypeError,IndexError,ValueError) as e:
        message = str(e) if str(e).startswith(('Choose ','Location ','Could ','Check ')) else 'Invalid input or incomplete forecast. Try a shorter trip or earlier departure.'
        return JsonResponse(dict(error=message),status=400)
