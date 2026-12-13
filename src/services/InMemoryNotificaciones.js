/**
 * Servicio en memoria de notificaciones a clientes, restaurantes y repartidores.
 */
class InMemoryNotificaciones
{
    constructor()
    {
        this.enviadas = [];
    }

    /** @param {string} destinatarioId @param {string} tipo @param {string} mensaje @returns {object} */
    notificar(destinatarioId, tipo, mensaje)
    {
        const aviso = {
            id: `NOT-${this.enviadas.length + 1}`,
            destinatarioId,
            tipo,
            mensaje,
        };

        this.enviadas.push(aviso);
        return aviso;
    }
}

module.exports = {
    InMemoryNotificaciones
};