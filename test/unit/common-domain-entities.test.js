const fs = require('fs');
const path = require('path');

const {
    EstadoPedido,
    EstadoAprobacion,
    EstadoReparto,
    MetodoPago,
} = require('../../src/domain/estados');
const { Plato } = require('../../src/domain/Plato');
const { Restaurante } = require('../../src/domain/Restaurante');
const { Repartidor } = require('../../src/domain/Repartidor');
const { Pedido } = require('../../src/domain/Pedido');

describe('Común · Entidades compartidas del dominio (SDD 2.2)', () => {
    test('Común · define los estados y enumerados del dominio', () => {
        expect(EstadoPedido).toEqual({
            PENDIENTE_ACEPTACION: 'PENDIENTE_ACEPTACION',
            EN_PREPARACION: 'EN_PREPARACION',
            LISTO_PARA_RECOGER: 'LISTO_PARA_RECOGER',
            EN_REPARTO: 'EN_REPARTO',
            ENTREGADO: 'ENTREGADO',
            RECHAZADO: 'RECHAZADO',
            CANCELADO: 'CANCELADO',
        });

        expect(EstadoAprobacion).toEqual({
            PENDIENTE: 'PENDIENTE',
            APROBADO: 'APROBADO',
            RECHAZADO: 'RECHAZADO',
        });

        expect(EstadoReparto).toEqual({
            OFERTADO: 'OFERTADO',
            ACEPTADO: 'ACEPTADO',
            RECHAZADO: 'RECHAZADO',
            EXPIRADO: 'EXPIRADO',
            COMPLETADO: 'COMPLETADO',
        });

        expect(MetodoPago).toEqual({
            TARJETA: 'TARJETA',
            BIZUM: 'BIZUM',
            EFECTIVO: 'EFECTIVO',
        });
    });

    test('Común · construye Plato y valida precio y disponibilidad', () => {
        const plato = new Plato({
            id_plato: 'PLA-01',
            id_restaurante: 'RES-01',
            nombre: 'Solomillo ibérico',
            precio: 18.5,
            tiempo_prep_min: 20,
            disponible: true,
            alergenos: ['gluten'],
        });

        expect(plato.id_plato).toBe('PLA-01');
        expect(plato.precio).toBe(18.5);
        expect(plato.disponible).toBe(true);
        expect(plato.alergenos).toEqual(['gluten']);
    });

    test('Común · construye Restaurante y evalúa pausa temporal y estado operativo', () => {
        const restaurante = new Restaurante({
            id_restaurante: 'RES-01',
            nombre: 'La Taberna Emeritense',
            abierto: true,
            estado_aprobacion: EstadoAprobacion.APROBADO,
            pausa_hasta: '2026-12-12T20:00:00.000Z',
        });

        expect(restaurante.estaPausado('2026-12-12T19:30:00.000Z')).toBe(true);
        expect(restaurante.estaOperativo('2026-12-12T19:30:00.000Z')).toBe(false);

        expect(restaurante.estaPausado('2026-12-12T20:01:00.000Z')).toBe(false);
        expect(restaurante.estaOperativo('2026-12-12T20:01:00.000Z')).toBe(true);
    });

    test('Común · construye Repartidor y gestiona rechazos consecutivos', () => {
        const repartidor = new Repartidor({
            id_repartidor: 'REP-01',
            nombre: 'Marta Sánchez',
            vehiculo: 'MOTO',
            disponible: true,
            rechazos_consecutivos: 4,
        });

        repartidor.registrarRechazo();
        expect(repartidor.rechazos_consecutivos).toBe(5);
        expect(repartidor.tienePenalizacionPorRechazos()).toBe(true);

        repartidor.reiniciarRechazos();
        expect(repartidor.rechazos_consecutivos).toBe(0);
        expect(repartidor.tienePenalizacionPorRechazos()).toBe(false);
    });

    test('Común · construye Pedido con estado inicial PENDIENTE_ACEPTACION', () => {
        const pedido = new Pedido({
            id_pedido: 'PED-01',
            id_cliente: 'CLI-01',
            id_restaurante: 'RES-01',
            importe_total: 28.0,
            metodo_pago: MetodoPago.TARJETA,
            creado_en: '2026-12-12T19:25:00.000Z',
        });

        expect(pedido.id_pedido).toBe('PED-01');
        expect(pedido.estado).toBe(EstadoPedido.PENDIENTE_ACEPTACION);
        expect(pedido.id_repartidor).toBeNull();
        expect(pedido.metodo_pago).toBe('TARJETA');
    });

    test('Común · src/domain no tiene dependencias de Express ni de infraestructura', () => {
        const domainDir = path.join(__dirname, '..', '..', 'src', 'domain');
        const files = fs.readdirSync(domainDir).filter((f) => f.endsWith('.js'));

        for(const file of files)
        {
            const content = fs.readFileSync(path.join(domainDir, file), 'utf8');
            expect(content).not.toMatch(/require\(['"](express|fs|http|https|net)['"]\)/);
            expect(content).not.toMatch(/repositories|services|http/);
        }
    });
});