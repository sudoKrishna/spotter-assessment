import requests


def fetch(url, **params):
    response = requests.get(url, params=params, timeout=12, headers={'User-Agent':'HaulcastTripPlanner/1.0'})
    response.raise_for_status()
    return response.json()
