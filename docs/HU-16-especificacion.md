# HU-16 · Valorar servicio y dejar propina (CU-17)

## Descripción
Como cliente, quiero calificar de 1 a 5 estrellas al restaurante y repartidor, dejar propina y modificar la valoración durante 24 horas, para dar retroalimentación del servicio.

## Criterios de aceptación y regla de negocio
- **CA1 (RN-17, RF-19)**: Solo se pueden valorar pedidos en estado `ENTREGADO`, con puntuación entre `1` y `5` estrellas. La propina se ingresa íntegra al repartidor.
- **CA2 (RN-17, RF-20)**: La valoración puede modificarse durante las `24 horas` siguientes a la entrega; pasado ese plazo, se rechaza la modificación.

## Endpoints
- `POST /ratings`: Crea la valoración (`201`, `400`, `404`, `409`).
- `PATCH /ratings/:id`: Modifica la valoración dentro de las 24 h (`200`, `400`, `404`, `409`).
