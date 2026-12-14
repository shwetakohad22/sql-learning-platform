// Themed datasets ka vocabulary. Naya theme add karna ho to bas yahan ek entry jodo.
import type { Theme, ThemeId } from "../types";

const PEOPLE = [
  "Aarav", "Diya", "Kabir", "Meera", "Rohan", "Isha", "Arjun", "Tara", "Vivaan",
  "Anaya", "Dev", "Riya", "Kunal", "Sana", "Yash", "Pooja", "Nikhil", "Zoya",
];
const CITIES = ["Nagpur", "Pune", "Delhi", "Mumbai", "Jaipur"];

export const THEMES: Record<ThemeId, Theme> = {
  school: {
    id: "school",
    label: "School",
    main: { table: "students", id: "id", name: "name", city: "city", num: "marks", cat: "course", nullable: "email" },
    names: PEOPLE,
    cities: CITIES,
    cats: ["Math", "Science", "History", "English", "Art"],
    numRange: [30, 100],
    nullRate: 0.35,
    child: { table: "exam_results", fk: "student_id", item: "subject", qty: "score", items: ["Math", "Physics", "Chemistry", "Biology", "Civics"] },
  },
  ecommerce: {
    id: "ecommerce",
    label: "E-commerce",
    main: { table: "customers", id: "id", name: "name", city: "city", num: "wallet_balance", cat: "tier", nullable: "coupon_code" },
    names: PEOPLE,
    cities: CITIES,
    cats: ["Basic", "Silver", "Gold", "Platinum", "Student"],
    numRange: [0, 5000],
    nullRate: 0.4,
    child: { table: "orders", fk: "customer_id", item: "product", qty: "quantity", items: ["Phone", "Shoes", "Laptop", "Book", "Watch"] },
  },
  hospital: {
    id: "hospital",
    label: "Hospital",
    main: { table: "patients", id: "id", name: "name", city: "city", num: "bill_amount", cat: "department", nullable: "insurance_id" },
    names: PEOPLE,
    cities: CITIES,
    cats: ["Cardiology", "Orthopedics", "Neurology", "Pediatrics", "ENT"],
    numRange: [500, 50000],
    nullRate: 0.3,
    child: { table: "visits", fk: "patient_id", item: "reason", qty: "days_stayed", items: ["Checkup", "Fever", "Fracture", "Surgery", "Scan"] },
  },
  cricket: {
    id: "cricket",
    label: "Cricket",
    main: { table: "players", id: "id", name: "name", city: "home_city", num: "runs", cat: "role", nullable: "nickname" },
    names: PEOPLE,
    cities: CITIES,
    cats: ["Batter", "Bowler", "All-rounder", "Keeper", "Opener"],
    numRange: [0, 9000],
    nullRate: 0.45,
    child: { table: "matches", fk: "player_id", item: "opponent", qty: "runs_scored", items: ["India", "Australia", "England", "Pakistan", "Sri Lanka"] },
  },
  food: {
    id: "food",
    label: "Food delivery",
    main: { table: "restaurants", id: "id", name: "name", city: "city", num: "avg_price", cat: "cuisine", nullable: "website" },
    names: [
      "Spice Hub", "Tandoor Tales", "Pizza Point", "Biryani Bhai", "Dosa Dhaba", "Chaat Corner",
      "Wok Station", "Burger Barn", "Thali House", "Momo Magic", "Curry Leaf", "Kebab Kingdom",
      "Roll Express", "Idli Ghar", "Pasta Place", "Sweet Tooth",
    ],
    cities: CITIES,
    cats: ["North Indian", "South Indian", "Chinese", "Italian", "Fast Food"],
    numRange: [80, 900],
    nullRate: 0.4,
    child: { table: "food_orders", fk: "restaurant_id", item: "dish", qty: "quantity", items: ["Paneer Tikka", "Dosa", "Noodles", "Pizza", "Burger"] },
  },
  bank: {
    id: "bank",
    label: "Bank",
    main: { table: "accounts", id: "id", name: "holder", city: "branch_city", num: "balance", cat: "account_type", nullable: "nominee" },
    names: PEOPLE,
    cities: CITIES,
    cats: ["Savings", "Current", "Salary", "Fixed", "Student"],
    numRange: [500, 500000],
    nullRate: 0.35,
    child: { table: "transactions", fk: "account_id", item: "kind", qty: "amount", items: ["Deposit", "Withdrawal", "UPI", "Transfer", "EMI"] },
  },
};

export const THEME_LIST: Theme[] = Object.values(THEMES);
