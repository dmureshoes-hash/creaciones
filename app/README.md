# Viora League (mockup UI)

Este directorio contiene un prototipo visual en **español** del overlay para Viora League.

## Cómo abrirlo
1. Levanta un servidor local:
   - `python -m http.server 8000 --directory app`
2. Abre `http://localhost:8000` en tu navegador.
3. Verás la interfaz con:
   - estado actual del campeón,
   - ítems bloqueados,
   - siguientes ítems recomendados,
   - emparejamientos sugeridos.

## Qué puedes probar
- **Actualizar datos**: simula una consulta a OP.GG con un dataset local.
- **Recalcular con IA**: ajusta la recomendación según campeón, rol y amenaza rival.
- **Simular cambio de partida**: rota las recomendaciones sin cambiar ítems ya comprados.
- **Reiniciar estado**: vuelve al estado inicial.

## Conectar el backend local (proxy + live data)
1. En otra terminal ejecuta:
   - `python backend/server.py`
2. En la UI activa **"Usar backend local"** y deja `http://localhost:3001`.
3. (Opcional) Activa **"Usar datos en vivo (Live Client API)"** para leer datos reales
   de la partida desde el cliente de LoL.
4. (Opcional) Activa **"Auto refrescar (cada 10s)"** para mantener todo actualizado.
5. Ahora la UI consultará:
   - `/api/opgg` (proxy con datos normalizados),
   - `/api/recommendations` (motor de recomendaciones con explicación).

## Sobre OP.GG
Este prototipo usa datos locales con el formato de OP.GG. Para conectarse a OP.GG real se necesita
un **backend** que haga de proxy (evita CORS) y normalice la información antes de pasarla a la IA.

> Nota: este mockup es estático. La integración en tiempo real se añadirá más adelante.
