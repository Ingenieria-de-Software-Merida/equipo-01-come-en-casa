const EstadoPedido = Object.freeze(
{
    PENDIENTE_ACEPTACION: 'PENDIENTE_ACEPTACION',
    EN_PREPARACION: 'EN_PREPARACION',
    LISTO_PARA_RECOGER: 'LISTO_PARA_RECOGER',
    EN_REPARTO: 'EN_REPARTO',
    ENTREGADO: 'ENTREGADO',
    RECHAZADO: 'RECHAZADO',
    CANCELADO: 'CANCELADO',
});

const EstadoAprobacion = Object.freeze(
{
    PENDIENTE: 'PENDIENTE',
    APROBADO: 'APROBADO',
    RECHAZADO: 'RECHAZADO',
});

const EstadoReparto = Object.freeze(
{
    OFERTADO: 'OFERTADO',
    ACEPTADO: 'ACEPTADO',
    RECHAZADO: 'RECHAZADO',
    EXPIRADO: 'EXPIRADO',
    COMPLETADO: 'COMPLETADO',
});

const MetodoPago = Object.freeze(
{
    TARJETA: 'TARJETA',
    BIZUM: 'BIZUM',
    EFECTIVO: 'EFECTIVO',
});

module.exports = {
    EstadoPedido,
    EstadoAprobacion,
    EstadoReparto,
    MetodoPago,
};