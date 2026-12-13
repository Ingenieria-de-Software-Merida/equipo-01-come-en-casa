const
{
    InMemoryRepository
} = require('./InMemoryRepository');
const
{
    Reparto,
    EstadoReparto
} = require('../domain/Reparto');

class RepartoRepositorio extends InMemoryRepository
{
    save(reparto)
    {
        const entidad = reparto instanceof Reparto ? reparto : new Reparto(reparto);
        if (entidad.id === undefined && entidad.id_reparto !== undefined)
        {
            entidad.id = entidad.id_reparto;
        }
        return super.save(entidad);
    }

    findOfertasPendientes()
    {
        return this.findAll((reparto) => reparto.estado === EstadoReparto.OFERTADO);
    }

    findByPedido(idPedido)
    {
        return this.findAll((reparto) => reparto.id_pedido === idPedido);
    }

    findPendienteByPedido(idPedido)
    {
        return (
            this.findAll(
                (reparto) =>
                reparto.id_pedido === idPedido && reparto.estado === EstadoReparto.OFERTADO,
            )[0] || null
        );
    }
}

module.exports = {
    RepartoRepositorio
};