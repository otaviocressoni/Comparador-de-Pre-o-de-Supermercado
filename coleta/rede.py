"""Acesso HTTP educado: identifica o robô, espera entre pedidos e recua quando o site pede."""
import json
import time
import urllib.error
import urllib.request

UA = "Mozilla/5.0 (compatible; ComparadorPrecosBot/0.1)"


class Limitado(Exception):
    """O site pediu para parar (HTTP 429) mesmo depois das esperas."""


def baixar(url: str, dados: bytes | None = None, tentativas: int = 3, espera_s: int = 30) -> bytes:
    cab = {"User-Agent": UA}
    if dados is not None:
        cab["Content-Type"] = "application/json"
    req = urllib.request.Request(url, data=dados, headers=cab)
    for i in range(tentativas):
        try:
            with urllib.request.urlopen(req, timeout=30) as r:
                return r.read()
        except urllib.error.HTTPError as e:
            if e.code != 429:
                raise
            if i == tentativas - 1:
                raise Limitado(url) from e
            time.sleep(espera_s * (i + 1))
    raise Limitado(url)


def baixar_json(url: str, **kw):
    return json.loads(baixar(url, **kw))
