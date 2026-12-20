# Come en Casa · MVP

Plataforma de pedidos y reparto de comida a domicilio para restaurantes locales; este MVP implementa el flujo central de pedidos, tiempos límite, reparto, valoraciones y liquidaciones.

Equipo o estudiante: Equipo 1 (Jose Antonio, Eduardo, Antonio, Hassana y Gonzalo) · Ingeniería del Software · Centro Universitario de Mérida · Curso 2026–2027

## 1. Qué hace

La especificación completa de cada historia de usuario se encuentra en `docs/HU-xx-especificacion.md`.

### HU-01 · Solicitar alta de restaurante
Permite solicitar el alta de un restaurante en Come en Casa.

- **CA1**: Registra la solicitud en estado PENDIENTE y notifica al administrador.
- **CA2**: Rechaza una segunda solicitud del mismo propietario.
- **RN-01**: Cada propietario puede tener un único local registrado.

También se comprueba que la solicitud incluya el identificador
del propietario, el nombre del restaurante y el CIF.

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

### HU-15 · Entregar y confirmar pedido

Como repartidor, quiero solicitar el PIN de 4 dígitos al cliente para validar la entrega en su app, para registrar formalmente la finalización del reparto.

- **CA1.** Dado que el repartidor llega a la dirección de entrega, cuando introduce el PIN de `4 dígitos` proporcionado por el cliente, el sistema valida el código, cambia el estado del pedido a `ENTREGADO`, completa el reparto y permite al cliente realizar una valoración (`RN-16`, `RF-18`).

El PIN debe coincidir exactamente con el almacenado en el pedido. Si es incorrecto o no contiene cuatro cifras, se rechaza la operación sin modificar los estados.

- 
### HU-16 · Valorar servicio y dejar propina

Como cliente, quiero calificar de 1 a 5 estrellas al restaurante y repartidor, dejar propina y modificar la valoración durante 24 horas, para dar retroalimentación del servicio.

- **CA1.** Dado que un cliente ha recibido su pedido (estado `ENTREGADO`) y no han transcurrido más de `24 horas` desde la entrega (`24:00` inclusive), cuando envía una puntuación válida (`1` a `5`) e introduce una propina, entonces el sistema guarda la valoración e ingresa la propina íntegra al repartidor (`RN-17`).
- **CA2.** Dado que el pedido aún no ha sido entregado, ya tiene una valoración registrada o han transcurrido más de `24 horas` desde la entrega (`24:01` o más), cuando el cliente intenta enviar o modificar una valoración, entonces el sistema rechaza la operación indicando el motivo correspondiente (`RN-17`).

## 2. Endpoints

### `POST /restaurants` · HU-01 

Petición aceptada (`201 Created` · `CA1`):

```http
POST /restaurants
Content-Type: application/json

{
  "id_restaurante": "RES-01",
  "id_usuario": "USR-01",
  "nombre": "El Puchero de la Abuela",
  "cif": "A12345678"
}
```
Respuesta (`201 Created`):
```json 
{
  "id_restaurante": "RES-01",
  "id_usuario": "USR-01",
  "nombre": "El Puchero de la Abuela",
  "cif": "A12345678",
  "estado_aprobacion": "PENDIENTE"
}
```

La respuesta incluye los atributos predeterminados de la entidad Restaurante.

Rechazo por segundo local del mismo propietario (`409 Conflict` · `CA2` · `RN-01`):

```http
POST /restaurants
Content-Type: application/json

{
  "id_restaurante": "RES-02",
  "id_usuario": "USR-01",
  "nombre": "El Pucherito de la Abuela",
  "cif": "B12345678"
}
```

Respuesta (`409 Conflict`):

```json
{
  "reason": "Solo se permite un local por restaurante"
}
```

Este rechazo se produce cuando USR-01 ya tiene un restaurante registrado o una solicitud pendiente.

Rechazo por identificador del propietario obligatorio (`400 Bad Request`):

```json
{
  "reason": "Se debe de introducir el ID del propietario."
}
```

Rechazo por nombre del restaurante obligatorio
(`400 Bad Request`):

```json
{
  "reason": "Se debe de introducir el nombre del restaurante."
}
```

Rechazo por CIF obligatorio
(`400 Bad Request`):

```json
{
  "reason": "Se debe de introducir el CIF del restaurante."
}
```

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

### `POST /deliveries/:id/confirm` · HU-15

Petición aceptada (`200 OK`):

```http
POST /deliveries/RPT-15/confirm
Content-Type: application/json

{
  "id_repartidor": "REP-01",
  "pin": "4821"
}
```

Ejemplo de respuesta:

```json
{
  "id_pedido": "PED-15",
  "id_reparto": "RPT-15",
  "estado_pedido": "ENTREGADO",
  "estado_reparto": "COMPLETADO",
  "entregado_en": "2026-12-17T12:00:00.000Z"
}
```

Petición rechazada por PIN incorrecto (`400 Bad Request`):

```http
POST /deliveries/RPT-15/confirm
Content-Type: application/json

{
  "id_repartidor": "REP-01",
  "pin": "9999"
}
```

Los estados del pedido y del reparto no se modifican.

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
| HU-15 · Entregar y confirmar pedido | `test/unit/HU-15-confirm-delivery.test.js` y `test/unit/HU-15-confirm-delivery-service.test.js` | `test/http/HU-15-confirm-delivery.test.js` |
| HU-16 · Valorar servicio y propina | `test/unit/HU-16-rate-service.test.js` | `test/http/HU-16-rate-service.test.js` |

## 4. Datos precargados

Los datos iniciales del backend se encuentran en `data/preloaded.json`.

### HU-15 · Entregar y confirmar pedido

| Dato | Identificador | Descripción |
| --- | --- | --- |
| Pedido | PED-15 | Pedido en estado EN_REPARTO |
| Reparto | RPT-15 | Reparto en estado ACEPTADO |
| Repartidor | REP-01 | Repartidor asignado al pedido |
| Cliente | CLI-01 | Cliente que recibe el pedido |
| PIN | 4821 | Código correcto de confirmación |

Estos datos permiten probar la confirmación de entrega
con un PIN correcto y con un PIN incorrecto.

## 5. Pruebas

### HU-15 · Entregar y confirmar pedido

Se han realizado 25 pruebas automatizadas para comprobar
el criterio de aceptación CA1 y la regla de negocio RN-16.

| Archivo | Pruebas | Qué comprueba |
| --- | --- | --- |
| HU-15-confirm-delivery.test.js (unit) | 9 | Validación del PIN y estado del pedido |
| HU-15-confirm-delivery-service.test.js | 7 | Confirmación del pedido y del reparto |
| HU-15-confirm-delivery.test.js (http) | 9 | Endpoint, códigos HTTP e integración con HU-16 |

Se comprueban tanto los casos correctos como los casos
de error, los valores límite del PIN y que no se modifican
los estados cuando se rechaza la entrega.

También se comprueba que el cliente puede valorar el
pedido después de confirmar su entrega.

## 6. Evidencias de CI

### HU-15 · Entregar y confirmar pedido

Durante el desarrollo he seguido el ciclo RED-GREEN,
escribiendo primero las pruebas y después la implementación.

| Fase | Commit | Ejecución CI | Resultado |
| --- | --- | --- | --- |
| Pruebas unitarias | 2c2b241 | [CI #70](https://github.com/Ingenieria-de-Software-Merida/equipo-01-come-en-casa/actions/runs/50070868421) | RED |
| Implementación del dominio | 219b39f | [CI #71](https://github.com/Ingenieria-de-Software-Merida/equipo-01-come-en-casa/actions/runs/50073772947) | GREEN |
| Pruebas del servicio | 73d64d0 | [CI #72](https://github.com/Ingenieria-de-Software-Merida/equipo-01-come-en-casa/actions/runs/50075365703) | RED |
| Implementación del servicio | 0907003 | [CI #73](https://github.com/Ingenieria-de-Software-Merida/equipo-01-come-en-casa/actions/runs/50077035687) | GREEN |
| Pruebas HTTP | b483a3f | [CI #74](https://github.com/Ingenieria-de-Software-Merida/equipo-01-come-en-casa/actions/runs/50093440762) | RED |
| Implementación del endpoint | 5748bbd | [CI #75](https://github.com/Ingenieria-de-Software-Merida/equipo-01-come-en-casa/actions/runs/50095089203) | GREEN |
| Integración con HU-16 | 9aa06e4 | [CI #76](https://github.com/Ingenieria-de-Software-Merida/equipo-01-come-en-casa/actions/runs/50095877056) | GREEN |
| Documentación y datos precargados | 87827b4 | [CI #77](https://github.com/Ingenieria-de-Software-Merida/equipo-01-come-en-casa/actions/runs/50101900866) | GREEN |

Las pruebas se ejecutan automáticamente mediante GitHub Actions.

Se han realizado tres ciclos RED-GREEN correspondientes
al dominio, al servicio y al endpoint HTTP.

Después de añadir los datos precargados se han superado
las 99 pruebas del proyecto, distribuidas en 22 suites.
De estas pruebas, 25 corresponden a la HU-15.

