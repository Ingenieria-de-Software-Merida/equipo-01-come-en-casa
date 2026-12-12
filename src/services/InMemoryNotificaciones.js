class InMemoryNotificaciones
{
    constructor()
    {
        this.enviadas = [];
    }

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

module.exports = { InMemoryNotificaciones };