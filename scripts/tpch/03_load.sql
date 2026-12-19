-- Bulk load TPC-H SF=1 .tbl files (stripping trailing '|' from each line)
COPY region   FROM PROGRAM 'sed "s/|$//" /tmp/tpch-out/region.tbl'   WITH (FORMAT csv, DELIMITER '|');
COPY nation   FROM PROGRAM 'sed "s/|$//" /tmp/tpch-out/nation.tbl'   WITH (FORMAT csv, DELIMITER '|');
COPY part     FROM PROGRAM 'sed "s/|$//" /tmp/tpch-out/part.tbl'     WITH (FORMAT csv, DELIMITER '|');
COPY supplier FROM PROGRAM 'sed "s/|$//" /tmp/tpch-out/supplier.tbl' WITH (FORMAT csv, DELIMITER '|');
COPY partsupp FROM PROGRAM 'sed "s/|$//" /tmp/tpch-out/partsupp.tbl' WITH (FORMAT csv, DELIMITER '|');
COPY customer FROM PROGRAM 'sed "s/|$//" /tmp/tpch-out/customer.tbl' WITH (FORMAT csv, DELIMITER '|');
COPY orders   FROM PROGRAM 'sed "s/|$//" /tmp/tpch-out/orders.tbl'   WITH (FORMAT csv, DELIMITER '|');
COPY lineitem FROM PROGRAM 'sed "s/|$//" /tmp/tpch-out/lineitem.tbl' WITH (FORMAT csv, DELIMITER '|');
