
/*
 * False-positive demonstration only.
 * Not part of the Juice Shop application.
 */

declare const models: any;

function constantSqlQuery() {
  const status = 'active';

  // Demo reference: FP-001
  // The interpolated value is a fixed trusted constant.
  // nosemgrep: acme-sequelize-template-sql
  models.sequelize.query(`SELECT * FROM Users WHERE status = '${status}'`);
}
