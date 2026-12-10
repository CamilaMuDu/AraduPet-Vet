import axios from 'axios';

const BASE_URL = import.meta.env.VITE_BASE_URL + 'factura';

class FacturaService {

  getFacturas(token) {
    return axios.get(BASE_URL, {
      headers: {
        Authorization: `Bearer ${token}`
      }
    });
  }

  getFacturaById(facturaId, token) {
    return axios.get(BASE_URL + '/get/' + facturaId, {
      headers: {
        Authorization: `Bearer ${token}`
      }
    });
  }

  crearFactura(datos, token) {
    return axios.post(BASE_URL + '/create', datos, {
      headers: {
        Authorization: `Bearer ${token}`
      }
    });
  }

  facturarProforma(idFactura, datos, token) {
    return axios.put(BASE_URL + '/update/' + idFactura, datos, {
      headers: {
        Authorization: `Bearer ${token}`
      }
    });
  }

  registrarPago(idFactura, datos, token) {
    return axios.put(
      BASE_URL + '/pagar',
      { ...datos, id_factura: idFactura },
      {
        headers: {
          Authorization: `Bearer ${token}`
        }
      }
    );
  }

  getVeterinarios(token) {
    return axios.get(BASE_URL + '/veterinarios', {
      headers: {
        Authorization: `Bearer ${token}`
      }
    });
  }
}
export default new FacturaService();