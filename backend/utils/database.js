const sql = require('mssql');
const path = require('path');
require('dotenv').config({ path: path.resolve(__dirname, '..', '.env') });

const dbquery = async (sql_query) => {
    const requiredEnv = ['DB_USER', 'DB_PASSWORD', 'DB_SERVER', 'DB_NAME'];
    const missingEnv = requiredEnv.filter((key) => !process.env[key]);
    if (missingEnv.length > 0) {
        throw new Error(`Missing database configuration: ${missingEnv.join(', ')}`);
    }

    const config = {
        user: process.env.DB_USER,
        password: process.env.DB_PASSWORD,
        server: process.env.DB_SERVER,
        database: process.env.DB_NAME,
        trustServerCertificate: process.env.DB_TRUST_SERVER_CERTIFICATE === 'true',
        pool: {
            max: 10,
            min: 0,
        },
    };


   const conn = await sql.connect(config)

/*    Al parecer en el request se pierde la conexion al hacer varias solicitudes a la vez. 
   Por lo cual en el constructor del Request debes colocar la conexión. 
   Si no la colocas tratará de adivinar la conexión abierta, 
   en ese momento puede que al hacer varias solicitudes escoge una conexión que está cerrada.
   https://es.stackoverflow.com/questions/146967/node-mssql-error-connection-is-closed-cuando-ejecuto-varias-consultas-a-la-v
   */

   let request = new sql.Request(conn)

   const result = await request.query(sql_query)

   conn.close()
   return result;

}


module.exports = dbquery;