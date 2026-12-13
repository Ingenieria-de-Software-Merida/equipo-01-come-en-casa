# HU-04 · Pausar recepción de pedidos (CU-05)

## Descripción
Como restaurante, quiero activar una pausa en la recepción de pedidos de hasta 60 minutos en momentos de saturación, para detener temporalmente la entrada de comandas sin modificar el tiempo de preparación.

## Criterios de aceptación y regla de negocio
- **CA1 (RN-04)**: Al activar una pausa de hasta `60 minutos`, el sistema inhabilita la llegada de nuevos pedidos y bloquea cualquier modificación o cancelación hasta que finalice el contador.
- **CA2 (RN-04)**: Si se intenta fijar una pausa superior a `60 minutos` o indefinida (`null`), el sistema la rechaza informando del límite máximo de 60 minutos.

## Endpoint
`POST /restaurants/:id/pause`
- **200 OK**: Devuelve `{ id_restaurante, pausaHasta, pausa_hasta }`.
- **400 Bad Request**: Duración inválida (`> 60`, `<= 0` o `null`).
- **404 Not Found**: Restaurante no encontrado.
- **409 Conflict**: Ya existe una pausa activa que no puede modificarse.
