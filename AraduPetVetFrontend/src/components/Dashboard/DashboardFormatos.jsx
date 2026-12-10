import i18n from '../../i18n/i18n';
export const formatoColones = (valor) =>
    new Intl.NumberFormat('es-CR', {
        style: 'currency',
        currency: 'CRC',
        minimumFractionDigits: 0,
        maximumFractionDigits: 0
    }).format(Number(valor) || 0);

export const formatoUnidades = (valor) => {
    const cantidad = Number(valor) || 0;
    return i18n.t('dashboard:dinamico.unidades', { count: cantidad });
};

export const formatoCitas = (valor) => {
    const cantidad = Number(valor) || 0;
    return i18n.t('dashboard:dinamico.citas', { count: cantidad });
};

export const textoSobreColor = (colorHex) => {
    const limpio = String(colorHex || '').replace('#', '');

    if (limpio.length !== 6) return '#fff';

    const canal = (inicio) => {
        const valor = parseInt(limpio.substring(inicio, inicio + 2), 16) / 255;
        return valor <= 0.03928 ? valor / 12.92 : ((valor + 0.055) / 1.055) ** 2.4;
    };

    const luminancia = 0.2126 * canal(0) + 0.7152 * canal(2) + 0.0722 * canal(4);

    return luminancia > 0.4 ? 'rgba(0, 0, 0, 0.87)' : '#fff';
};