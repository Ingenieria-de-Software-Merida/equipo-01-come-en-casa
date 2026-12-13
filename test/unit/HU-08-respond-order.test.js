const { PedidoServicio } = require('../../src/services/PedidoServicio');
const { PedidoRepositorio } = require('../../src/repositories/PedidoRepositorio');
const { PromocionRepositorio } = require('../../src/repositories/PromocionRepositorio');
const { InMemoryRepository } = require('../../src/repositories/InMemoryRepository');
const { InMemoryPasarelaPago } = require('../../src/services/InMemoryPasarelaPago');
const { InMemoryNotificaciones } = require('../../src/services/InMemoryNotificaciones');
const { fixedClock } = require('../../src/clock');
const { EstadoPedido, MetodoPago } = require('../../src/domain/estados');

describe('HU-08 · Aceptar o rechazar pedido (Pruebas unitarias)', () => {
    function buildServicio(creadoEnIso = '2026-12-12T20:00:00.000Z')
    {
        const clock = fixedClock(creadoEnIso);
        const pedidos = new PedidoRepositorio([
            {
                id_pedido: 'PED-01',
                id_cliente: 'CLI-01',
                id_restaurante: 'RES-01',
                estado: EstadoPedido.PENDIENTE_ACEPTACION,
                importe_total: 25,
                metodo_pago: MetodoPago.TARJETA,
                creado_en: creadoEnIso,
            },
        ]);
        const pasarelaPago = new InMemoryPasarelaPago();
        const notificaciones = new InMemoryNotificaciones();

        const servicio = new PedidoServicio({
            pedidos,
            restaurantes: new InMemoryRepository(),
            platos: new InMemoryRepository(),
            promociones: new PromocionRepositorio(),
            pasarelaPago,
            notificaciones,
            clock,
        });

        return { servicio, pedidos, pasarelaPago, notificaciones, clock };
    }

    test.each([
        [300, true, 'ACEPTADO', 0],
        [301, false, EstadoPedido.CANCELADO, 1],
    ])(
        'HU-08 CA1/CA2 (RN-12) · Respuesta a los %s s -> aceptado=%s, estado=%s, reembolsos=%s',
        (segundos, esperadoOk, estadoFinal, reembolsosEsperados) => {
            const { servicio, pedidos, pasarelaPago, notificaciones, clock } = buildServicio();
            clock.advanceSeconds(segundos);

            if(esperadoOk)
            {
                const pedido = servicio.responderPedido('PED-01', 'RES-01', true);
                expect(pedido.estado).toBe(estadoFinal);
                expect(pasarelaPago.reembolsos).toHaveLength(reembolsosEsperados);
                expect(notificaciones.enviadas).toHaveLength(1);
                expect(notificaciones.enviadas[0].tipo).toBe('PEDIDO_ACEPTADO');
            }
            else
            {
                expect(() => servicio.responderPedido('PED-01', 'RES-01', true)).toThrow(
                    'El plazo de 5 minutos para aceptar el pedido ha expirado',
                );
                expect(pedidos.findById('PED-01').estado).toBe(estadoFinal);
                expect(pasarelaPago.reembolsos).toHaveLength(reembolsosEsperados);
                expect(pasarelaPago.reembolsos[0].importe).toBe(25);
            }
        },
    );

    test('HU-08 · Rechazo activo antes de 5 min cancela, reembolsa y notifica motivo', () => {
        const { servicio, pasarelaPago, notificaciones, clock } = buildServicio();
        clock.advanceSeconds(60);

        const pedido = servicio.responderPedido('PED-01', 'RES-01', false, 'Sin stock');
        expect(pedido.estado).toBe(EstadoPedido.CANCELADO);
        expect(pasarelaPago.reembolsos).toHaveLength(1);
        expect(notificaciones.enviadas[0].mensaje).toBe('Sin stock');
    });
});
