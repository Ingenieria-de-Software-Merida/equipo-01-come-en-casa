class Repartidor
{
    constructor({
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

    registrarRechazo()
    {
        this.rechazos_consecutivos += 1;
        return this.rechazos_consecutivos;
    }

    reiniciarRechazos()
    {
        this.rechazos_consecutivos = 0;
    }

    tienePenalizacionPorRechazos(umbral = 5)
    {
        return this.rechazos_consecutivos >= umbral;
    }
}

module.exports = { Repartidor };