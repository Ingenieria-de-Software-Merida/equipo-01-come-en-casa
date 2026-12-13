# HU-08 · Aceptar o rechazar pedido (CU-09)

## Descripción
Como restaurante, quiero disponer de un temporizador de 5 minutos para aceptar o rechazar los pedidos entrantes, para confirmar la capacidad de atención en cocina.

## Criterios de aceptación y regla de negocio
- **CA1 (RN-12)**: Si el restaurante pulsa "Aceptar" antes de 5 min (`<= 300 s`), el pedido pasa a `ACEPTADO` y se notifica la confirmación al cliente.
- **CA2 (RN-12)**: Si transcurren más de 5 min (`> 300 s`) sin respuesta, el pedido pasa a `CANCELADO` automáticamente y se efectúa el reembolso íntegro al cliente en la pasarela de pago.

## Endpoint
`PATCH /orders/:id/response`
- **200 OK**: Devuelve el pedido actualizado (`ACEPTADO` o `CANCELADO` por rechazo activo).
- **400 Bad Request**: Faltan datos obligatorios (`id_restaurante`, `aceptado`).
- **404 Not Found**: Pedido no encontrado.
- **409 Conflict**: Plazo de 5 minutos expirado o estado previo inválido (`{ reason }`).
