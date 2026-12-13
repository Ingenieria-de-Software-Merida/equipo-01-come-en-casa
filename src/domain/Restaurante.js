const
{
    EstadoAprobacion
} = require('./estados');

class Restaurante
{
    constructor(
    {
        id_restaurante,
        id_usuario = null,
        nombre,
        cif = null,
        radio_km = 5.0,
        pedido_minimo = 0,
        horario_apertura = '12:00',
        horario_cierre = '23:59',
        margen_cierre_min = 15,
        pausa_hasta = null,
        abierto = true,
        estado_aprobacion = EstadoAprobacion.APROBADO,
    })
    {
        this.id_restaurante = id_restaurante;
        this.id_usuario = id_usuario;
        this.nombre = nombre;
        this.cif = cif;
        this.radio_km = radio_km;
        this.pedido_minimo = pedido_minimo;
        this.horario_apertura = horario_apertura;
        this.horario_cierre = horario_cierre;
        this.margen_cierre_min = margen_cierre_min;
        this.pausa_hasta = pausa_hasta;
        this.abierto = Boolean(abierto);
        this.estado_aprobacion = estado_aprobacion;
    }

    estaPausado(ahora)
    {
        if (!this.pausa_hasta)
        {
            return false;
        }
        return new Date(this.pausa_hasta).getTime() > new Date(ahora).getTime();
    }

    estaOperativo(ahora)
    {
        return (
            this.abierto &&
            this.estado_aprobacion === EstadoAprobacion.APROBADO &&
            !this.estaPausado(ahora)
        );
    }
}

module.exports = {
    Restaurante
};