const { InMemoryPasarelaPago } = require('../../src/services/InMemoryPasarelaPago');
const { InMemoryNotificaciones } = require('../../src/services/InMemoryNotificaciones');

describe('Común · Stubs de pagos y notificaciones', () => {
    test('Común · registra un cobro con tarjeta y devuelve confirmación', () => {
        const pasarela = new InMemoryPasarelaPago();
        const res = pasarela.cobrarPedido('PED-01', 24.5, 'TARJETA');

        expect(res).toMatchObject({ pedidoId: 'PED-01', importe: 24.5, estado: 'APROBADO' });
        expect(pasarela.cobros).toHaveLength(1);
    });

    test('Común · rechaza el cobro cuando la pasarela simula un fallo', () => {
        const pasarela = new InMemoryPasarelaPago({ fallarSiguienteCobro: true });

        expect(() => pasarela.cobrarPedido('PED-01', 24.5, 'BIZUM'))
            .toThrow('Error al procesar el pago en la pasarela externa');
    });

    test('Común · registra un reembolso total o parcial', () => {
        const pasarela = new InMemoryPasarelaPago();
        const reembolso = pasarela.reembolsar('PED-01', 24.5);

        expect(reembolso).toMatchObject({ pedidoId: 'PED-01', importe: 24.5, estado: 'REEMBOLSADO' });
        expect(pasarela.reembolsos).toHaveLength(1);
    });

    test('Común · almacena notificaciones enviadas dentro de la app', () => {
        const notificaciones = new InMemoryNotificaciones();
        notificaciones.notificar('CLI-01', 'PEDIDO_ACEPTADO', 'Tu pedido ha sido aceptado');

        expect(notificaciones.enviadas).toHaveLength(1);
        expect(notificaciones.enviadas[0]).toMatchObject({
            destinatarioId: 'CLI-01',
            tipo: 'PEDIDO_ACEPTADO',
        });
    });
});