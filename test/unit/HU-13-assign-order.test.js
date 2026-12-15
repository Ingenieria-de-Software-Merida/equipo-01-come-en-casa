const { fixedClock } = require('../../src/clock');
const { RepartidorRepositorio } = require('../../src/repositories/RepartidorRepositorio');
const { RepartoRepositorio } = require('../../src/repositories/RepartoRepositorio');
const { PedidoRepositorio } = require('../../src/repositories/PedidoRepositorio');
const { InMemoryPasarelaPago } = require('../../src/services/InMemoryPasarelaPago');
const { InMemoryNotificaciones } = require('../../src/services/InMemoryNotificaciones');
const { RepartoServicio } = require('../../src/services/RepartoServicio');
const { EstadoPedido } = require('../../src/domain/estados');

describe('HU-13 · Asignar o reasignar pedido (Pruebas unitarias)', () => {
    function buildContext(clockIso = '2026-12-15T12:00:00.000Z') {
        const clock = fixedClock(clockIso);
        const pedidos = new PedidoRepositorio([
            {
                id_pedido: 'PED-10',
                id_cliente: 'CLI-01',
                id_restaurante: 'RES-01',
                estado: EstadoPedido.EN_PREPARACION,
                importe_total: 25,
                creado_en: clockIso,
            },
        ]);
        const repartidores = new RepartidorRepositorio([
            {
                id_repartidor: 'REP-01',
                disponible: true,
                prioridad: 2,
                rechazos_consecutivos: 0,
                valoracion_media: 4.5,
                distancia_km: 1.2,
            },
            {
                id_repartidor: 'REP-02',
                disponible: true,
                prioridad: 2,
                rechazos_consecutivos: 0,
                valoracion_media: 4.8,
                distancia_km: 3.5,
            },
        ]);
        const repartos = new RepartoRepositorio([]);
        const pasarelaPago = new InMemoryPasarelaPago();
        const notificaciones = new InMemoryNotificaciones();

        const servicio = new RepartoServicio({
            repartos,
            repartidores,
            pedidos,
            pasarelaPago,
            notificaciones,
            clock,
        });

        return { servicio, clock, pedidos, repartidores, repartos, pasarelaPago, notificaciones };
    }

    test('HU-13 CA1 · Selecciona primero al repartidor con menor distancia cuando empatan en prioridad', () => {
        const { servicio } = buildContext();

        const oferta = servicio.asignarPedido({ id_pedido: 'PED-10' });

        expect(oferta.id_repartidor).toBe('REP-01');
    });

    test.each([
        [5, false], // Con 5 rechazos previos, al llegar a 6 supera "más de 5"
        [4, true],  // Con 4 rechazos previos, al llegar a 5 no supera "más de 5"
    ])(
        'HU-13 CA2 · Tras un nuevo rechazo con %i previos, reduce prioridad = %s',
        (rechazosPrevios, mantienePrioridad) => {
            const { servicio, repartidores } = buildContext();
            const rep = repartidores.findById('REP-01');
            const prioridadInicial = rep.prioridad;
            rep.rechazos_consecutivos = rechazosPrevios;

            servicio.registrarRechazoReparto('REP-01', 'PED-10');

            if (mantienePrioridad) {
                expect(repartidores.findById('REP-01').prioridad).toBe(prioridadInicial);
            } else {
                expect(repartidores.findById('REP-01').prioridad).toBeLessThan(prioridadInicial);
            }
        }
    );

    test('HU-13 CA3 · Sin repartidores disponibles tras 15 min cancela, notifica y reembolsa', () => {
        const { clock, pedidos, pasarelaPago, notificaciones } = buildContext();
        const servicioSinRepartidores = new RepartoServicio({
            repartos: new RepartoRepositorio([]),
            repartidores: new RepartidorRepositorio([]),
            pedidos,
            pasarelaPago,
            notificaciones,
            clock,
        });

        clock.advanceSeconds(15 * 60);

        expect(() => servicioSinRepartidores.asignarPedido({ id_pedido: 'PED-10' })).toThrow();
        expect(pedidos.findById('PED-10').estado).toBe(EstadoPedido.CANCELADO);
        expect(pasarelaPago.reembolsos).toHaveLength(1);
        expect(notificaciones.enviadas.length).toBeGreaterThan(0);
    });
});
