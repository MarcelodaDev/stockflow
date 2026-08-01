const dumpDb = async (pool) => {
    try {
        let sqlDump = '-- MySQL Database Dump\n\n';
        
        // Settings for foreign keys to avoid dump restore issues
        sqlDump += 'SET FOREIGN_KEY_CHECKS=0;\n\n';

        // Get all tables
        const [tablesRows] = await pool.query('SHOW TABLES');
        if (tablesRows.length === 0) return sqlDump;
        
        const dbNameKey = Object.keys(tablesRows[0])[0];
        const tables = tablesRows.map(row => row[dbNameKey]);

        for (const table of tables) {
            // Get table creation script
            const [createRow] = await pool.query(`SHOW CREATE TABLE \`${table}\``);
            sqlDump += `DROP TABLE IF EXISTS \`${table}\`;\n`;
            sqlDump += `${createRow[0]['Create Table']};\n`;

            // Get table data
            const [rows] = await pool.query(`SELECT * FROM \`${table}\``);
            for (const row of rows) {
                const columns = Object.keys(row).map(c => `\`${c}\``).join(', ');
                const values = Object.values(row).map(v => {
                    if (v === null) return 'NULL';
                    if (typeof v === 'string') return `'${v.replace(/'/g, "\\'")}'`;
                    if (v instanceof Date) return `'${v.toISOString().slice(0, 19).replace('T', ' ')}'`;
                    return v;
                }).join(', ');
                sqlDump += `INSERT INTO \`${table}\` (${columns}) VALUES (${values});\n`;
            }
            sqlDump += '\n';
        }
        
        sqlDump += 'SET FOREIGN_KEY_CHECKS=1;\n';
        return sqlDump;
    } catch (e) {
        throw e;
    }
};

module.exports = dumpDb;
