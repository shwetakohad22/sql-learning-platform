import { runSql } from "./db";

export async function seedStudent() {
  await runSql(
    `DROP TABLE IF EXISTS enrollments;
        DROP TABLE IF EXISTS students;
       
        CREATE TABLE students(id int PRIMARY KEY, name text, city text, marks int );
        INSERT INTO students VALUES (1,'Shweta', 'Nagpur', 98),(2,'Harsh', 'Nagpur', 95),  (3,'Rahul','Delhi',67),
         (4,'Sneha','Pune',88), (5,'Vikram','Mumbai',74), (6,'Neha','Delhi',95);
       
         CREATE TABLE enrollments (student_id int, course text);
           INSERT INTO enrollments VALUES (1,'Math'),(1,'Science'),(2,'Math'),(3,'History'),(4,'Math'),(5,'Science'),(6,'History');`,
  );
}
