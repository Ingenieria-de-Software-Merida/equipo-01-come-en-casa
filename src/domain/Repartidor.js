/** Número de rechazos consecutivos a partir del cual se penaliza la prioridad (RN-18). */
const LIMITE_RECHAZOS_CONSECUTIVOS = 5;
const
{
    BusinessRuleError
} = require('./BusinessRuleError');
/**
 * Entidad Repartidor: gestiona disponibilidad, prioridad y rechazos consecutivos (RN-18).
 */
class Repartidor
{
    /**
     * @param {object} params
     * @param {string} params.id_repartidor
     * @param {string|null} [params.id_usuario=null]
     * @param {string} params.nombre
     * @param {string} [params.vehiculo="MOTO"]
     * @param {boolean} [params.disponible=true]
     * @param {number} [params.prioridad=2]
     * @param {number} [params.rechazos_consecutivos=0]
     * @param {number} [params.saldo_efectivo_pendiente=0]
     */
    constructor(
    {
        id_repartidor,
        id_usuario = null,
        nombre,
        vehiculo = 'MOTO',
        disponible = true,
        prioridad = 2,
        rechazos_consecutivos = 0,
        saldo_efectivo_pendiente = 0,
    })
    {
        this.id_repartidor = id_repartidor;
        this.id_usuario = id_usuario;
        this.nombre = nombre;
        this.vehiculo = vehiculo;
        this.disponible = Boolean(disponible);
        this.prioridad = prioridad;
        this.rechazos_consecutivos = rechazos_consecutivos;
        this.saldo_efectivo_pendiente = saldo_efectivo_pendiente;
    }

    /**
     * Cambiamos la disponibilidad del repartidor (HU-11, RF-15).
     * @param {boolean} disponible
     */
    cambiarDisponibilidad(disponible)
    {
        if (typeof disponible !== 'boolean')
        {
            throw new BusinessRuleError(
                400,
                'La disponibilidad debe ser un booleano'
            );
        }

        this.disponible = disponible;
    }

    /** Resetea a 0 el contador de rechazos consecutivos. */
    registrarAceptacion()
    {
        this.rechazos_consecutivos = 0;
    }

    reiniciarRechazos()
    {
        this.registrarAceptacion();
    }

    /** Incrementa rechazos y penaliza prioridad si alcanza el límite (RN-18). @returns {number} */
    registrarRechazo()
    {
        this.rechazos_consecutivos += 1;
        if (this.tienePenalizacionPorRechazos())
        {
            this.prioridad = Math.max(1, this.prioridad - 1);
        }
        return this.rechazos_consecutivos;
    }

    /** @param {number} [umbral] @returns {boolean} */
    tienePenalizacionPorRechazos(umbral = LIMITE_RECHAZOS_CONSECUTIVOS)
    {
        return this.rechazos_consecutivos >= umbral;
    }
}

module.exports = {
    Repartidor,
    LIMITE_RECHAZOS_CONSECUTIVOS
};