const LIMITE_RECHAZOS_CONSECUTIVOS = 5;

class Repartidor
{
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

    registrarAceptacion()
    {
        this.rechazos_consecutivos = 0;
    }

    reiniciarRechazos()
    {
        this.registrarAceptacion();
    }

    registrarRechazo()
    {
        this.rechazos_consecutivos += 1;
        if (this.tienePenalizacionPorRechazos())
        {
            this.prioridad = Math.max(1, this.prioridad - 1);
        }
        return this.rechazos_consecutivos;
    }

    tienePenalizacionPorRechazos(umbral = LIMITE_RECHAZOS_CONSECUTIVOS)
    {
        return this.rechazos_consecutivos >= umbral;
    }
}

module.exports = {
    Repartidor,
    LIMITE_RECHAZOS_CONSECUTIVOS
};