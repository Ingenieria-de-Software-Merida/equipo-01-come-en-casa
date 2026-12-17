# HU-15 · Entregar y confirmar pedido (CU-16)

## Descripción

Como repartidor, quiero solicitar el PIN de 4 dígitos al cliente
para validar la entrega en su app, para registrar formalmente
la finalización del reparto.

## Criterios de aceptación y regla de negocio

- **CA1 (RN-16, RF-18)**: Dado que el repartidor llega a la
  dirección de entrega, cuando introduce el PIN de cuatro
  cifras proporcionado por el cliente, el sistema valida
  el código, marca el pedido como ENTREGADO y permite
  al cliente realizar una valoración.

- **RN-16**: La entrega se confirmará mediante un código
  PIN de cuatro cifras.

## Casos de prueba

- PIN correcto: se confirma la entrega.
- PIN incorrecto: se rechaza la entrega.
- PIN de tres cifras: se rechaza la entrega.
- PIN de cinco cifras: se rechaza la entrega.
- PIN con letras: se rechaza la entrega.
- PIN vacío: se rechaza la entrega.
- PIN correcto con cero inicial: se confirma la entrega.
- Pedido inexistente: se rechaza la operación.
- Pedido ya entregado: se rechaza la operación.
- Repartidor incorrecto: se rechaza la operación.

En los casos de rechazo, el estado del pedido no debe cambiar.

## Diseño

Se reutilizarán las entidades, servicios y repositorios
existentes para validar el PIN y actualizar el estado
del pedido.

La fecha de entrega se guardará para permitir la valoración
del servicio correspondiente a la HU-16.

## Implementación

Para implementar esta historia he utilizado las entidades y los servicios que ya estaban definidos en el proyecto.

- `Pedido.js`: valida el formato del PIN, comprueba que coincide con el del pedido y actualiza su estado a `ENTREGADO`.
- `Reparto.js`: cambia el estado del reparto a `COMPLETADO`.
- `RepartoServicio.js`: comprueba que existen el pedido y el reparto, verifica el repartidor asignado y guarda los cambios en los repositorios.
- `repartoRoutes.js`: permite realizar la confirmación mediante una petición HTTP.
- Se registra la fecha de entrega utilizando el reloj del sistema para permitir las valoraciones de la HU-16.

## Endpoint

`POST /deliveries/:id/confirm`

El identificador de la URL corresponde al reparto. En el cuerpo de la petición se indica el identificador del repartidor y el PIN.

Respuestas posibles:

- `200`: entrega confirmada correctamente.
- `400`: PIN incorrecto, formato no válido o datos obligatorios ausentes.
- `404`: pedido o reparto inexistente.
- `409`: estado incorrecto, repartidor no asignado o entrega ya confirmada.

## Pruebas realizadas

- `test/unit/HU-15-confirm-delivery.test.js`
- `test/unit/HU-15-confirm-delivery-service.test.js`
- `test/http/HU-15-confirm-delivery.test.js`

Se han realizado 16 pruebas unitarias y 9 pruebas HTTP. También se ha comprobado la integración con la HU-16, verificando que el cliente puede valorar el pedido después de confirmar su entrega.

## Alcance y precondiciones

Para confirmar la entrega, el pedido debe encontrarse en estado `EN_REPARTO`, tener un PIN asignado y estar asociado a un reparto aceptado por el repartidor correspondiente.

La generación y comunicación del PIN, la recogida del pedido y la gestión de la disponibilidad del repartidor no se han implementado en esta historia. Las pruebas preparan los datos necesarios para comprobar la confirmación de entrega.

## Referencias al SRS y al SDD

La implementación de la HU-15 se basa en los siguientes apartados de la documentación del equipo:

- SRS: CU-16, Entregar y confirmar pedido.
- SRS: RF-18, confirmación de entrega mediante PIN.
- SRS: RN-16, código PIN de cuatro dígitos.
- SDD: apartado 2.4, Contratos e interfaces.
  Operación Reparto.confirmarEntrega(pedidoId, repartidorId, pin).

En la implementación he separado las responsabilidades entre las clases Pedido, Reparto y RepartoServicio.

El servicio recibe el identificador del reparto, localiza el pedido asociado y comprueba que el repartidor y el PIN son correctos.

Si se cumplen las condiciones, el pedido pasa a ENTREGADO y el reparto a COMPLETADO, registrando la fecha de entrega para permitir la valoración posterior de la HU-16.

Se mantiene el comportamiento definido en el contrato del SDD, aunque se ha adaptado la estructura de la operación a los servicios existentes en el backend.

La notificación al restaurante y los flujos alternativos de soporte del CU-16 quedan fuera de la implementación del criterio de aceptación CA1 de esta práctica.