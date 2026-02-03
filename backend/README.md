# Backend (proxy + recomendaciones)

Este backend de prototipo hace tres cosas:

1. **Proxy OP.GG (normalizado)**: entrega JSON con el formato esperado por la UI.
2. **Conector Live Client Data API**: consulta `https://127.0.0.1:2999` si hay una partida activa.
3. **Motor de recomendaciones**: combina datos del mock + contexto (amenaza) y explica por qué.

> Nota: el proxy real a OP.GG **requiere** una fuente permitida. Por defecto usa el dataset local.
> La Live Client Data API solo responde cuando LoL está abierto y hay una partida en curso.

## Ejecutar

```bash
python backend/server.py
```

### Endpoints

| Endpoint | Descripción |
| --- | --- |
| `/api/opgg?champion=Kai'Sa` | Devuelve datos normalizados del mock o de `OPGG_SOURCE_URL`. |
| `/api/live` | Devuelve datos en vivo si la API local está disponible (incluye `summary`). |
| `/api/recommendations?champion=Kai'Sa&enemy=Caitlyn&threat=armor` | Recomendación con explicación. |

## Variables de entorno

- `OPGG_SOURCE_URL`: URL a un servicio propio que entregue JSON compatible (por ejemplo, un scraper interno).
- `OPGG_SOURCE_TOKEN`: token opcional para autenticar la petición.
