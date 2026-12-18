# Come en Casa · MVP

Plataforma de pedidos y reparto de comida a domicilio para restaurantes locales; este MVP implementa el flujo central de pedidos, tiempos límite, reparto, valoraciones y liquidaciones.

Equipo o estudiante: Equipo 1 (Jose Antonio, Eduardo, Antonio, Hassana y Gonzalo) · Ingeniería del Software · Centro Universitario de Mérida · Curso 2026–2027

## 1. Qué hace

La especificación completa de cada historia de usuario se encuentra en `docs/HU-xx-especificacion.md`.

### HU-07 · Realizar y pagar pedido

Como cliente, quiero realizar y pagar mi pedido eligiendo método de pago y aplicando, si procede, una promoción disponible, para recibir la comida en mi domicilio con un tiempo estimado de entrega.

- **CA1.** Dado que el cliente selecciona platos disponibles de un restaurante operativo e introduce un método de pago válido (`TARJETA`, `BIZUM` o `EFECTIVO` hasta `40,00 €`), cuando tramita el pedido, entonces el sistema lo registra en estado `PENDIENTE_ACEPTACION` y calcula el tiempo estimado de entrega (ETA) según la distancia en línea recta y una velocidad de referencia de `20 km/h` (`RN-15`).
- **CA2.** Dado que el cliente selecciona pago en efectivo y el importe total supera los `40,00 €` (`40,01 €` o más), cuando intenta confirmar la compra, entonces el sistema rechaza el pedido indicando el límite máximo de `40 €` en efectivo (`RN-09`).
- **CA3.** Dado que el cliente aplica un código promocional o disfruta de envío gratuito por ser su primer pedido, cuando intenta acumular más de un descuento en la misma compra o reutilizar una promoción ya aplicada, entonces el sistema rechaza la acumulación permitiendo un único descuento por pedido y usuario (`RN-10`, `RN-11`).
- **CA4.** Dado que restan menos de `15 min` para el cierre de cocina del restaurante (`14 min` o menos), cuando el cliente intenta tramitar la compra, entonces el sistema la rechaza indicando el cierre inminente de cocina (`RN-08`).

### HU-04 · Pausar recepción de pedidos

Como restaurante, quiero activar una pausa en la recepción de pedidos de hasta 60 minutos en momentos de saturación, para detener temporalmente la entrada de comandas sin modificar el tiempo de preparación.

- **CA1.** Dado que el restaurante se encuentra saturado en hora punta, cuando activa la función de pausa indicando una duración de hasta `60 min`, entonces el sistema inhabilita la llegada de nuevos pedidos y bloquea cualquier modificación o cancelación del tiempo de pausa hasta que finalice el contador (`RN-04`).
- **CA2.** Dado que un restaurante intenta fijar una pausa superior a `60 min` (`61 min` o más) o de carácter indefinido, cuando introduce dicha opción, entonces el sistema la rechaza e informa de que el límite máximo es de `60 minutos` (`RN-04`).

### HU-08 · Aceptar o rechazar pedido

Como restaurante, quiero disponer de un temporizador de 5 minutos para aceptar o rechazar los pedidos entrantes, para confirmar la capacidad de atención en cocina.

- **CA1.** Dado que se recibe un pedido en la tableta del restaurante, cuando el personal pulsa «Aceptar» antes de `5 min` (`5:00` inclusive), entonces el sistema cambia el estado del pedido a aceptado (`ACEPTADO`) y notifica la confirmación al cliente (`RN-12`).
- **CA2.** Dado que transcurren `5 min` sin respuesta por parte del restaurante (`5:01` o más) o lo rechaza, cuando el contador llega a cero, entonces el sistema cancela la orden automáticamente y efectúa el reembolso total e íntegro al cliente (`RN-12`).

### HU-11 · Gestionar disponibilidad del repartidor

Como repartidor, quiero cambiar mi estado a conectado o desconectado en la aplicación, para señalar si me encuentro disponible para recibir asignaciones.

- **CA1.** Dado que un repartidor se encuentra conectado (`disponible = true`), cuando cambia su estado a desconectado (`disponible = false`), entonces el sistema excluye su perfil de las siguientes ofertas de reparto una vez procesado el cambio (`RF-15`).

### HU-12 · Aceptar oferta de reparto

Como repartidor, quiero tener un plazo de 60 segundos para aceptar o rechazar cada oferta de entrega, para decidir la aceptación del servicio.

- **CA1.** Dado que un repartidor recibe una propuesta de reparto, cuando pulsa «Aceptar» dentro del margen de `60 s` (`60 s` inclusive), entonces el sistema le asigna el pedido para su recogida y reinicia su contador de rechazos consecutivos (`RN-14`).
- **CA2.** Dado que pasan `60 s` sin respuesta del repartidor (`61 s` o más) o si la rechaza activamente, cuando se agota el tiempo, entonces el sistema contabiliza la omisión como rechazo, reduce su prioridad si supera `5` rechazos consecutivos y transmite la propuesta al siguiente repartidor (`RN-14`, `RN-18`).

### HU-13 · Asignar o reasignar pedido

Como sistema automatizado, quiero ofrecer la entrega al repartidor disponible según cercanía y prioridad y reembolsar al cliente si no hay disponibilidad, para coordinar la logística.

- **CA1.** Dado que un pedido entra en estado `"En preparación"`, cuando el sistema busca repartidor, entonces los ordena evaluando la menor distancia en línea recta y el nivel de prioridad (mayor valoración y menor acumulado de rechazos) (`RF-14`, `RN-18`, `RN-19`).
- **CA2.** Dado que un repartidor acumula más de `5` rechazos o ausencias de respuesta consecutivas, cuando se registra la sexta omisión, entonces el sistema disminuye su prioridad de asignación (`RN-18`).
- **CA3.** Dado que no existen repartidores disponibles o todos han rechazado la oferta, cuando finalizan las consultas, entonces el sistema cancela la orden, notifica a las partes e inicia el reembolso automático al cliente (`RN-21`, `RF-27`).
- 
### HU-16 · Valorar servicio y dejar propina

Como cliente, quiero calificar de 1 a 5 estrellas al restaurante y repartidor, dejar propina y modificar la valoración durante 24 horas, para dar retroalimentación del servicio.

- **CA1.** Dado que un cliente ha recibido su pedido (estado `ENTREGADO`) y no han transcurrido más de `24 horas` desde la entrega (`24:00` inclusive), cuando envía una puntuación válida (`1` a `5`) e introduce una propina, entonces el sistema guarda la valoración e ingresa la propina íntegra al repartidor (`RN-17`).
- **CA2.** Dado que el pedido aún no ha sido entregado, ya tiene una valoración registrada o han transcurrido más de `24 horas` desde la entrega (`24:01` o más), cuando el cliente intenta enviar o modificar una valoración, entonces el sistema rechaza la operación indicando el motivo correspondiente (`RN-17`).

## 2. Endpoints

### `POST /orders` · HU-07

Petición aceptada (`201 Created`):

```http
POST /orders
Content-Type: application/json

{
  "id_cliente": "CLI-01",
  "id_restaurante": "RES-01",
  "lineas": [
    { "id_plato": "PLT-01", "cantidad": 1 },
    { "id_plato": "PLT-02", "cantidad": 1 }
  ],
  "metodo_pago": "TARJETA",
  "distancia_km": 4
}
```

Rechazo por límite en efectivo (`400 Bad Request` · `RN-09`):

```json
{
  "reason": "Los pagos en mano no pueden exceder los 40 €"
}
```

### `POST /restaurants/:id/pause` · HU-04

Petición aceptada (`200 OK`):

```http
POST /restaurants/RES-01/pause
Content-Type: application/json

{
  "duracionMinutos": 60
}
```

Rechazo por límite de duración (`400 Bad Request` · `RN-04`):

```json
{
  "reason": "El límite máximo de pausa es de 60 minutos"
}
```

### `PATCH /orders/:id/response` · HU-08

Petición aceptada (`200 OK`):

```http
PATCH /orders/PED-01/response
Content-Type: application/json

{
  "id_restaurante": "RES-01",
  "aceptado": true
}
```

Rechazo por expiración (`409 Conflict` · `RN-12`):

```json
{
  "reason": "El plazo de 5 minutos para aceptar el pedido ha expirado"
}
```
### `PATCH /drivers/:id/availability` · HU-11

Petición aceptada (`200 OK`):

```http
PATCH /drivers/REP-01/availability
Content-Type: application/json

{
  "disponible": false
}
```

Rechazo por disponibilidad inválida (`400 Bad Request`):

```json
{
  "reason": "La disponibilidad debe ser un booleano"
}
```

Rechazo por repartidor inexistente (`404 Not Found`):

```json
{
  "reason": "Repartidor no encontrado"
}
```


### `POST /deliveries/:id/accept` · HU-12

Petición aceptada (`200 OK`):

```http
POST /deliveries/RPT-01/accept
Content-Type: application/json

{
  "id_repartidor": "REP-01"
}
```

Rechazo por expiración (`409 Conflict` · `RN-14`):

```json
{
  "reason": "El plazo de 60 segundos para aceptar la oferta ha expirado"
}
```

### `POST /deliveries/assign` · HU-13

Petición aceptada (`200 OK`):

```http
POST /deliveries/assign
Content-Type: application/json

{
  "id_pedido": "PED-10"
}
```
Cancelación y reembolso sin repartidores tras 15 min (`409 Conflict` · `RN-21`):

```json
{
  "reason": "No hay repartidores disponibles; el pedido ha sido cancelado y reembolsado"
}
```

### `POST /ratings` y `PATCH /ratings/:id` · HU-16

Petición aceptada (`201 Created`):

```http
POST /ratings
Content-Type: application/json

{
  "id_pedido": "PED-01",
  "id_cliente": "CLI-01",
  "puntuacion_restaurante": 4,
  "puntuacion_repartidor": 5,
  "propina": 3.5
}
```

Rechazo por expiración de 24 h (`409 Conflict` · `RN-17`):

```json
{
  "reason": "El plazo de 24 horas para modificar la valoración ha expirado"
}
```

## 3. Cómo ejecutar y probar

```bash
npm install
npm start
npm test
```

| Historia | Pruebas unitarias | Pruebas HTTP |
| --- | --- | --- |
| HU-04 · Pausar recepción | `test/unit/HU-04-pause-orders.test.js` | `test/http/HU-04-pause-orders.test.js` |
| HU-07 · Realizar y pagar pedido | `test/unit/HU-07-create-order.test.js` | `test/http/HU-07-create-order.test.js` |
| HU-08 · Aceptar o rechazar pedido | `test/unit/HU-08-respond-order.test.js` | `test/http/HU-08-respond-order.test.js` |
| HU-11 · Gestionar disponibilidad | `test/unit/HU-11-availability.test.js` | `test/http/HU-11-availability.test.js` |

| HU-12 · Aceptar oferta de reparto | `test/unit/HU-12-accept-delivery.test.js` | `test/http/HU-12-accept-delivery.test.js` |
| HU-13 · Asignar o reasignar pedido | `test/unit/HU-13-assign-order.test.js` | `test/http/HU-13-assign-order.test.js` |
| HU-16 · Valorar servicio y propina | `test/unit/HU-16-rate-service.test.js` | `test/http/HU-16-rate-service.test.js` |
