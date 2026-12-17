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

## Implementación prevista

- Pedido.js: validación del PIN y actualización del estado.
- Reparto.js: finalización del reparto.
- RepartoServicio.js: gestión de la confirmación de entrega.
- Pruebas unitarias con Jest.
- Pruebas HTTP con Supertest.