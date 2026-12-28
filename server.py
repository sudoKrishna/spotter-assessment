import secrets
import time
from pathlib import Path

from django.conf import settings
from django.core.wsgi import get_wsgi_application
from django.http import JsonResponse, FileResponse
from django.urls import path
from whitenoise import WhiteNoise

from engine import plan, requests

dist = Path(__file__).parent/'dist'
settings.configure(SECRET_KEY=secrets.token_hex(), ROOT_URLCONF=__name__, ALLOWED_HOSTS=['*'])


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


urlpatterns = [path('', lambda request: FileResponse(open(dist/'index.html','rb'))), path('api',api)]
application = WhiteNoise(get_wsgi_application(),root=str(dist))
