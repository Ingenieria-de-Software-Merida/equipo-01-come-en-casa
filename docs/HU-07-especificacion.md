# HU-07 · Realizar y pagar pedido (CU-08)

## Descripción
Como cliente, quiero seleccionar mi método de pago (Tarjeta, Bizum o Efectivo hasta 40.00 €), aplicar un máximo de un descuento por pedido y consultar el tiempo estimado de llegada, para completar la compra.

## Criterios de aceptación y reglas de negocio
- **CA1 (RN-15)**: El tiempo estimado de entrega se calcula como `Tentrega = Tcocina + (D / 20 km/h) * 60 min`, usando el mayor tiempo de preparación de los platos seleccionados, y se envía la comanda al restaurante.
- **CA2 (RN-09)**: Los pedidos en efectivo no pueden superar los `40.00 €`.
- **CA3 (RN-10, RN-11)**: Solo se permite aplicar una promoción por pedido. El primer pedido de cada cliente tiene gastos de envío gratuitos, no acumulable con otras promociones.
- **CA4 (RN-08)**: No se aceptan pedidos durante los últimos `15 minutos` antes del cierre de cocina del restaurante.

## Endpoint
`POST /orders`
- **201 Created**: Devuelve el pedido creado en estado `PENDIENTE_ACEPTACION` con `tiempo_estimado_min` e `importe_total`.
- **400 Bad Request**: Incumplimiento de `RN-08`, `RN-09`, `RN-10`/`RN-11` o datos obligatorios ausentes (`{ reason }`).
- **404 Not Found**: Restaurante o código promocional no encontrado (`{ reason }`).
