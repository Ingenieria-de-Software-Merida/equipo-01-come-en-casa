# HU-01 · Solicitar alta de restaurante

## Caso de uso

CU-01: Solicitar alta de restaurante
CU-02: Evaluar alta de restaurante


## Historia de usuario

Como restaurante, quiero enviar la solicitud de alta aportando mis datos comerciales y de contacto, para que el administrador de la plataforma compruebe que mi local está registrado debidamente y me otorgue acceso a la aplicación.


## Criterio de aceptación

### CA1

Un restaurante sin otro local registrado puede solicitar el alta.

El sistema:
- Guarda la solicitud en estado PENDIENTE.
- Notifica al administrador.


### CA2

Si el propietario ya tiene un restaurante registrado, el sistema rechaza la nueva solicitud.


## Regla de negocio

RN-01: Cada restaurante solo podrá tener un local registrado y necesitará la aprobación para darse de alta.


## Implementración

Servicio: src/services/AltaRestauranteServicio.js

Ruta: src/http/altaRestauranetRoutes.js

Endpoint: POST /restaurants

Repositorio:
src/repositories/RestauranteRepositorio.js

Entidad: src/domain/Restaurante.js


## Pruebas

Pruebas unitarias: test/unit/HU-01-solicitar.alta.test.js

Pruebas HTTP: test/http/HU-01-solicitar-alta.test.js

Se comprueban:
- CA1: solicitud aceptada.
- CA2: segundo local rechazado.
- RN-01: propietarios diferentes.
- RN-01: solicitud pendiente.
- Entradas inválidas: propietario, nombre, CIF.


