# HU-11 · Gestionar disponibilidad del repartidor (CU-12)

## Descripción

Como repartidor, quiero cambiar mi estado a conectado o desconectado en la aplicación, para señalar si me encuentro disponible para recibir asignaciones.

## Criterios de aceptación

- **CA1 (RF-15):** Dado que un repartidor se encuentra conectado (`disponible = true`), cuando cambia su estado a desconectado (`disponible = false`), entonces el sistema excluye su perfil de las siguientes ofertas de reparto una vez procesado el cambio.

## Comportamientos complementarios y validaciones

- Un repartidor desconectado puede volver a conectarse mediante `disponible = true`.
- El estado de disponibilidad debe ser un valor booleano.
- Los valores de tipo incorrecto, nulos o ausentes se rechazan sin modificar el estado.
- El repartidor debe existir en el repositorio.
- Repetir un cambio al mismo estado no produce efectos adicionales.
- El cambio de disponibilidad de un repartidor no afecta a los demás.

## Trazabilidad con el SDD v1.2

- **2.1. Tarjetas CRC:** entidad Repartidor y responsabilidad de conexión a la plataforma.
- **2.3. Patrones de diseño:** patrón Repositorio.
- **3.1. Modelo de datos:** entidad REPARTIDOR.
- **5.1. Estilo arquitectónico:** separación en cuatro capas.
- **5.2. Conexiones externas:** comunicación del estado conectado/desconectado del repartidor (RF-15).
- **5.3. Componentes y módulos:** LogisticaYReparto.
- **ADR-01:** arquitectura modular en cuatro capas.
- **ADR-02:** utilización de API REST para operaciones transaccionales.

## Diseño e implementación

| Capa | Clase o archivo | Responsabilidad |
| --- | --- | --- |
| Presentación | repartidorRoutes.js | Recibir la petición HTTP y devolver el resultado. |
| Aplicación | RepartidorServicio | Buscar el repartidor, cambiar su disponibilidad y guardar el estado. |
| Dominio | Repartidor | Validar y modificar el estado de disponibilidad. |
| Persistencia | RepartidorRepositorio | Guardar el repartidor y consultar los disponibles. |

Se reutiliza la operación `findDisponibles()` del repositorio para excluir automáticamente a los repartidores desconectados de las nuevas ofertas gestionadas por RepartoServicio.

## Endpoint

`PATCH /drivers/:id/availability`

Cuerpo de la petición:

```json
{
    "disponible": false
}
```

- **200 OK:** Estado actualizado correctamente. Devuelve los datos del repartidor con su disponibilidad actualizada.
- **400 Bad Request:** La disponibilidad debe ser un booleano.
- **404 Not Found:** Repartidor no encontrado.

## Pruebas

- Unitarias: `test/unit/HU-11-availability.test.js`.
- HTTP e integración: `test/http/HU-11-availability.test.js`.

Se comprueban los cambios de estado, las entradas inválidas, la independencia entre repartidores, la repetición de operaciones y la exclusión de repartidores desconectados en nuevas ofertas.

## Alcance del MVP

La disponibilidad se almacena mediante el repositorio en memoria del proyecto. No se implementan en esta historia la autenticación, la persistencia en PostgreSQL ni la comunicación mediante WebSockets.