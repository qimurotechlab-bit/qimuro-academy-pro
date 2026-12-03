export type PathwayId = "software-engineering" | "ai-engineering" | "cloud-infrastructure" | "systems-architecture";

export const pathways: { id: PathwayId; title: string; blurb: string }[] = [
  { id: "software-engineering", title: "Software Engineering", blurb: "Build applications, backend services and production-ready software." },
  { id: "ai-engineering", title: "AI Engineering", blurb: "Build, experiment with and deploy practical AI systems." },
  { id: "cloud-infrastructure", title: "Cloud & Infrastructure", blurb: "Understand deployment, infrastructure and system operations." },
  { id: "systems-architecture", title: "Systems Architecture", blurb: "Design reliable, portable and distributed technology systems." },
];

export type ModuleId = "foundations" | "javascript" | "automation" | "ai-service";

export const modules: { id: ModuleId; pathway: PathwayId; title: string; blurb: string }[] = [
  { id: "foundations", pathway: "software-engineering", title: "Python foundations", blurb: "Variables, functions, decisions and loops: the building blocks of every program." },
  { id: "javascript", pathway: "software-engineering", title: "JavaScript foundations", blurb: "The same building blocks in the language of the web." },
  { id: "automation", pathway: "ai-engineering", title: "Automation with Python", blurb: "Clean, summarize and report on data the way real automations do." },
  { id: "ai-service", pathway: "ai-engineering", title: "AI as a service", blurb: "Call an AI service from your code, write clear prompts, read replies safely and handle failures." },
];

export type Lesson = {
  id: string; module: ModuleId; language?: "python" | "javascript" /* defaults to python */; async?: boolean /* test uses await */; title: string; summary: string;
  body: string[]; example: string; task: string; hint: string;
  starter: string; test: string; // test is Python; it sees `ns` (your code's variables), `output` (what it printed) and check(cond, message)
};

export const lessons: Lesson[] = [
  {
    id: "hello-python", module: "foundations", title: "Hello, Python", summary: "Variables and print: store a value and show it.",
    body: [
      "A program is a list of instructions the computer follows from top to bottom.",
      "A variable is a name that holds a value. Text goes inside quotes.",
      "print() shows something on the screen. An f-string, written f\"...\", lets you put a variable inside text using curly braces.",
    ],
    example: 'name = "Amina"\nprint("Hello,", name)\nprint(f"Welcome to {name}\'s workspace")',
    task: "Create a variable called city that holds the name of your city. Then print exactly: Hello from <your city>!",
    hint: 'Try city = "Nairobi" and then print(f"Hello from {city}!"). Spelling and the exclamation mark must match.',
    starter: '# 1. Store your city in a variable called city\ncity = ""\n\n# 2. Print: Hello from <your city>!\n',
    test: `city = ns.get("city")
check(isinstance(city, str) and city.strip() != "", 'Create a variable called city that holds text, like city = "Nairobi".')
if isinstance(city, str) and city.strip() != "":
    check(output.strip() == f"Hello from {city}!", f"Print exactly: Hello from {city}!")`,
  },
  {
    id: "numbers", module: "foundations", title: "Numbers and calculations", summary: "Let Python do the arithmetic for you.",
    body: [
      "Python can calculate with + (add), - (subtract), * (multiply) and / (divide).",
      "// divides and drops the decimals, and % gives the remainder. For example 7 // 2 is 3 and 7 % 2 is 1.",
      "You can store the result of a calculation in a new variable and use it later.",
    ],
    example: "price = 120\nquantity = 3\ntotal = price * quantity\nprint(total)   # 360\nprint(7 / 2)   # 3.5\nprint(7 // 2)  # 3\nprint(7 % 2)   # 1",
    task: "A shop sells items at price each and a customer buys quantity items. Create a variable total that equals price * quantity, then print exactly: Total: followed by the total, for example Total: 1000.",
    hint: 'After calculating total, use print(f"Total: {total}").',
    starter: "price = 250\nquantity = 4\n\n# Calculate the total cost, then print it like:  Total: 1000\n",
    test: `check("total" in ns and ns["total"] == ns.get("price", 0) * ns.get("quantity", 0), "Create a variable called total that equals price * quantity.")
if "total" in ns:
    check(output.strip() == f"Total: {ns['total']}", f"Print exactly: Total: {ns['total']}")`,
  },
  {
    id: "functions", module: "foundations", title: "Reusable steps: functions", summary: "Package steps into a function you can use again.",
    body: [
      "A function is a named set of steps you can reuse. def starts one, the indented lines are its body, and return sends a result back.",
      "Anything you put in the brackets after the name is an input the function receives.",
    ],
    example: "def double(n):\n    return n * 2\n\nprint(double(21))   # 42",
    task: "Write a function kes_to_usd(kes) that converts Kenyan shillings to US dollars using this example rate: 130 shillings = 1 dollar. Round the answer to 2 decimal places.",
    hint: "Divide kes by 130, and wrap the result in round(value, 2). Use return, not print.",
    starter: "def kes_to_usd(kes):\n    # your code here\n    pass\n",
    test: `f = ns.get("kes_to_usd")
check(callable(f), "Define a function called kes_to_usd.")
if callable(f):
    for kes, usd in [(1300, 10.0), (650, 5.0), (0, 0.0), (100, 0.77)]:
        check(f(kes) == usd, f"kes_to_usd({kes}) should return {usd}")`,
  },
  {
    id: "decisions", module: "foundations", title: "Making decisions", summary: "Use if, elif and else so a program can choose.",
    body: [
      "if lets your program choose what to do. Conditions use > (greater), < (less), >= , <= , == (equal) and != (not equal).",
      "elif adds more choices, and else catches everything left over. Python checks them in order and runs the first one that is true.",
      "Indentation matters: the indented lines belong to the choice above them.",
    ],
    example: 'temperature = 31\nif temperature > 30:\n    print("Hot")\nelif temperature > 20:\n    print("Warm")\nelse:\n    print("Cool")',
    task: 'Write a function grade(score) that returns "A" for 80 or more, "B" for 60 to 79, and "C" for anything below 60.',
    hint: "Check the highest case first: if score >= 80, then elif score >= 60, then else. Use return for each.",
    starter: "def grade(score):\n    # your code here\n    pass\n",
    test: `f = ns.get("grade")
check(callable(f), "Define a function called grade.")
if callable(f):
    for s, g in [(95, "A"), (80, "A"), (79, "B"), (60, "B"), (59, "C"), (0, "C")]:
        check(f(s) == g, f'grade({s}) should return "{g}"')`,
  },
  {
    id: "loops", module: "foundations", title: "Repeating work: loops", summary: "Let the computer repeat steps for you.",
    body: [
      "A list holds many values, written in square brackets: [4, 8, 15].",
      "A for loop repeats its steps once for each item in a list. len(numbers) tells you how many items there are.",
      "Loops are how programs do repetitive work for you, which is the heart of automation.",
    ],
    example: "total = 0\nfor n in [4, 8, 15]:\n    total = total + n\nprint(total)   # 27",
    task: "Write a function average(numbers) that returns the average of a list of numbers. Use a loop to add them up, then divide by how many there are. If the list is empty, return 0.",
    hint: "Start total = 0, loop through numbers adding each one, then return total / len(numbers). Handle the empty list first.",
    starter: "def average(numbers):\n    # your code here\n    pass\n",
    test: `f = ns.get("average")
check(callable(f), "Define a function called average.")
if callable(f):
    for nums, avg in [([2, 4, 6], 4), ([10], 10), ([1, 2], 1.5), ([], 0)]:
        check(f(nums) == avg, f"average({nums}) should return {avg}")`,
  },
  {
    id: "lists-dicts", module: "automation", title: "Lists and dictionaries", summary: "Hold many values, and whole records, in one variable.",
    body: [
      "A list keeps values in order. The first item is number 0, and append() adds one to the end.",
      "A dictionary maps keys to values, like a labelled form: {\"name\": \"Wanjiru\", \"acres\": 3}. You read a value with its key, such as farmer[\"acres\"].",
      "A list of dictionaries is how programs hold records, like the rows of a spreadsheet. Almost every automation starts with data in this shape.",
    ],
    example: 'fruits = ["mango", "banana"]\nfruits.append("pawpaw")\nprint(fruits[0], len(fruits))   # mango 3\n\nfarmer = {"name": "Wanjiru", "crop": "maize", "acres": 3}\nprint(farmer["crop"])           # maize\nfarmer["acres"] = 4',
    task: 'Write a function total_acres(farms) that takes a list of dictionaries, each with an "acres" number, and returns the sum of all the acres.',
    hint: "Start total = 0, loop through farms, and add farm[\"acres\"] each time. Return the total at the end.",
    starter: "def total_acres(farms):\n    # your code here\n    pass\n",
    test: `f = ns.get("total_acres")
check(callable(f), "Define a function called total_acres.")
if callable(f):
    check(f([{"acres": 3}, {"acres": 4.5}]) == 7.5, 'total_acres([{"acres": 3}, {"acres": 4.5}]) should return 7.5')
    check(f([]) == 0, "total_acres([]) should return 0")
    check(f([{"name": "x", "acres": 10}]) == 10, "Add up only the acres, and ignore the other keys")`,
  },
  {
    id: "clean-text", module: "automation", title: "Cleaning text", summary: "Real data is messy. Fix it with a few string tools.",
    body: [
      "Real data arrives messy: extra spaces, odd capital letters, empty entries. Cleaning it is usually the first step of an automation.",
      "strip() removes spaces from both ends, title() capitalizes each word, and split(\",\") breaks text into a list at every comma. \" | \".join(items) does the reverse.",
    ],
    example: 'raw = "  Nairobi , MOMBASA,kisumu  "\ncities = []\nfor part in raw.split(","):\n    cities.append(part.strip().title())\nprint(cities)             # [\'Nairobi\', \'Mombasa\', \'Kisumu\']\nprint(" | ".join(cities)) # Nairobi | Mombasa | Kisumu',
    task: "Write a function clean_names(text) that takes names separated by commas and returns a list of the names with extra spaces removed and each name in Title Case. Skip any empty entries.",
    hint: "Loop over text.split(\",\"). Strip each piece first, and only append it to your list if it is not empty.",
    starter: "def clean_names(text):\n    # your code here\n    pass\n",
    test: `f = ns.get("clean_names")
check(callable(f), "Define a function called clean_names.")
if callable(f):
    check(f("  amina , JOHN,  wanjiru ") == ["Amina", "John", "Wanjiru"], 'clean_names("  amina , JOHN,  wanjiru ") should return ["Amina", "John", "Wanjiru"]')
    check(f("a,,b, ") == ["A", "B"], 'clean_names("a,,b, ") should return ["A", "B"]: skip empty entries')
    check(f("") == [], 'clean_names("") should return an empty list')`,
  },
  {
    id: "csv-data", module: "automation", title: "Reading CSV data", summary: "Turn spreadsheet-style text into records you can use.",
    body: [
      "CSV (comma-separated values) is a spreadsheet saved as plain text. The first line holds the column names, and each line after it is a row.",
      "csv.DictReader turns each row into a dictionary. io.StringIO lets it read from a string as if it were a file.",
      "Every value arrives as text, so convert numbers with float() or int() before doing arithmetic.",
    ],
    example: 'import csv, io\n\ntext = "name,price\\nmaize flour,150\\nsugar,210"\nrows = list(csv.DictReader(io.StringIO(text)))\nprint(rows[0]["name"])          # maize flour\nprint(float(rows[1]["price"]))  # 210.0',
    task: "Write a function total_price(csv_text). The CSV has the columns item, price and quantity. Return the total cost: price times quantity, added up over every row.",
    hint: "Loop over csv.DictReader(io.StringIO(csv_text)). For each row, add float(row[\"price\"]) * float(row[\"quantity\"]) to a running total.",
    starter: "import csv, io\n\ndef total_price(csv_text):\n    # your code here\n    pass\n",
    test: `def close(a, b):
    return isinstance(a, (int, float)) and abs(a - b) < 1e-6
f = ns.get("total_price")
check(callable(f), "Define a function called total_price.")
if callable(f):
    check(close(f("item,price,quantity\\nmaize flour,150,2\\nsugar,210,1"), 510), "For maize flour (150 x 2) and sugar (210 x 1) the total should be 510")
    check(close(f("item,price,quantity\\ntea,99.5,2"), 199), "Prices can have decimals: tea at 99.5 x 2 should give 199")
    check(close(f("item,price,quantity"), 0), "With no rows, the total should be 0")`,
  },
  {
    id: "summarize", module: "automation", title: "Summarizing data", summary: "Add up amounts per category with a dictionary.",
    body: [
      "Many automations answer one question: how much per category? A dictionary is perfect for it. Each category is a key, and its running total is the value.",
      "totals.get(key, 0) gives the current total, or 0 if the key is new. Adding to it and storing it back builds the summary row by row.",
      "In for crop, kg in sales, each pair in the list is unpacked into two names.",
    ],
    example: 'sales = [("maize", 3), ("beans", 2), ("maize", 4)]\ntotals = {}\nfor crop, kg in sales:\n    totals[crop] = totals.get(crop, 0) + kg\nprint(totals)   # {\'maize\': 7, \'beans\': 2}',
    task: 'Write a function totals_by_category(rows). It takes a list of dictionaries, each with a "category" and an "amount", and returns a dictionary that maps each category to the sum of its amounts.',
    hint: "Start with totals = {}. For each row, set totals[row[\"category\"]] = totals.get(row[\"category\"], 0) + row[\"amount\"].",
    starter: "def totals_by_category(rows):\n    # your code here\n    pass\n",
    test: `f = ns.get("totals_by_category")
check(callable(f), "Define a function called totals_by_category.")
if callable(f):
    rows = [{"category": "food", "amount": 100}, {"category": "fuel", "amount": 50}, {"category": "food", "amount": 25}]
    check(f(rows) == {"food": 125, "fuel": 50}, 'For food 100 + 25 and fuel 50 it should return {"food": 125, "fuel": 50}')
    check(f([]) == {}, "With no rows it should return an empty dictionary: {}")`,
  },
  {
    id: "json-data", module: "automation", title: "JSON: the language of APIs", summary: "Read and write the format that web services speak.",
    body: [
      "JSON is a text format for structured data. Almost every web service and app uses it to send information to another program.",
      "json.loads(text) turns JSON text into Python lists and dictionaries, and json.dumps(data) turns them back into text. JSON's true, false and null become True, False and None in Python.",
    ],
    example: 'import json\n\ntext = \'{"town": "Kisumu", "temps": [24, 27, 25]}\'\ndata = json.loads(text)\nprint(data["town"], max(data["temps"]))   # Kisumu 27\nprint(json.dumps({"ok": True}))           # {"ok": true}',
    task: 'Write a function hottest_town(json_text). The JSON is a list of objects like {"town": "Kisumu", "temp": 31}. Return the name of the town with the highest temp, or None if the list is empty.',
    hint: "Use json.loads to get a list of dictionaries. Loop through it, keeping track of the highest temp seen so far and its town.",
    starter: "import json\n\ndef hottest_town(json_text):\n    # your code here\n    pass\n",
    test: `f = ns.get("hottest_town")
check(callable(f), "Define a function called hottest_town.")
if callable(f):
    data = '[{"town": "Kisumu", "temp": 31}, {"town": "Nakuru", "temp": 24}, {"town": "Mombasa", "temp": 33}]'
    check(f(data) == "Mombasa", "Mombasa (33) is the hottest town in the sample data")
    check(f('[{"town": "Eldoret", "temp": 19}]') == "Eldoret", "A list with one town should return that town")
    check(f("[]") is None, "An empty list should return None")`,
  },
  {
    id: "sales-report", module: "automation", title: "Your first automation: a sales report", summary: "Combine everything to turn raw data into a finished report.",
    body: [
      "Now put it all together. A real automation reads data, cleans and summarizes it, and produces a result a person can use.",
      "Break the job into steps: read the rows, add up each product, build one line per product in alphabetical order, then add a total line.",
      "f\"{value:.2f}\" shows a number with two decimals, sorted() puts keys in alphabetical order, and \"\\n\".join(lines) joins lines into one block of text.",
    ],
    example: 'totals = {"maize": 1200, "beans": 450}\nlines = []\nfor name in sorted(totals):\n    lines.append(f"{name}: {totals[name]:.2f}")\nprint("\\n".join(lines))\n# beans: 450.00\n# maize: 1200.00',
    task: 'Write a function sales_report(csv_text). The CSV has the columns product, quantity and price. Return a text report with one line per product in alphabetical order, formatted like "maize: 1200.00" (quantity times price, added up over all of that product\'s rows), then a final line "TOTAL: 1650.00" with the grand total.',
    hint: "Reuse what you learned: read rows with csv.DictReader, add up quantity times price per product in a dictionary, then build the lines with sorted(), and finish with the TOTAL line.",
    starter: "import csv, io\n\ndef sales_report(csv_text):\n    # your code here\n    pass\n",
    test: `f = ns.get("sales_report")
check(callable(f), "Define a function called sales_report.")
if callable(f):
    data = "product,quantity,price\\nmaize,10,100\\nbeans,5,90\\nmaize,2,100"
    want = "beans: 450.00\\nmaize: 1200.00\\nTOTAL: 1650.00"
    got = f(data)
    check(isinstance(got, str) and got.strip() == want, "For the sample data the report should be exactly:\\n" + want)
    empty = f("product,quantity,price")
    check(isinstance(empty, str) and empty.strip() == "TOTAL: 0.00", "With no rows the report should be just: TOTAL: 0.00")`,
  },
  {
    id: "js-hello", module: "javascript", language: "javascript", title: "Hello, JavaScript", summary: "Variables and console.log: store a value and show it.",
    body: [
      "A program is a list of instructions the computer follows from top to bottom.",
      "A variable is a name that holds a value. const makes one that never changes, and let makes one you can change later. Text goes inside quotes.",
      "console.log() shows something on the screen. A template literal, written with backticks like `Hello ${name}`, lets you put a variable inside text.",
    ],
    example: 'const name = "Amina";\nconsole.log("Hello,", name);\nconsole.log(`Welcome to ${name}\'s workspace`);',
    task: "Create a constant called city that holds the name of your city. Then print exactly: Hello from <your city>!",
    hint: 'Try const city = "Nairobi"; and then console.log(`Hello from ${city}!`); Spelling and the exclamation mark must match.',
    starter: '// 1. Store your city in a constant called city\nconst city = "";\n\n// 2. Print: Hello from <your city>!\n',
    test: `const ok = typeof city === "string" && city.trim() !== "";
check(ok, 'Create a constant called city that holds text, like const city = "Nairobi";');
if (ok) {
  check(output.trim() === "Hello from " + city + "!", "Print exactly: Hello from " + city + "!");
}`,
  },
  {
    id: "js-numbers", module: "javascript", language: "javascript", title: "Numbers and calculations", summary: "Let JavaScript do the arithmetic for you.",
    body: [
      "JavaScript calculates with + (add), - (subtract), * (multiply) and / (divide). % gives the remainder, so 7 % 2 is 1.",
      "Store the result of a calculation in a new constant and use it later. Math.round() rounds to the nearest whole number.",
    ],
    example: "const price = 120;\nconst quantity = 3;\nconst total = price * quantity;\nconsole.log(total);           // 360\nconsole.log(7 / 2);           // 3.5\nconsole.log(7 % 2);           // 1\nconsole.log(Math.round(2.6)); // 3",
    task: "A shop sells items at price each and a customer buys quantity items. Create a constant total that equals price * quantity, then print exactly: Total: followed by the total, for example Total: 1000.",
    hint: "After calculating total, use console.log(`Total: ${total}`);",
    starter: "const price = 250;\nconst quantity = 4;\n\n// Calculate the total cost, then print it like:  Total: 1000\n",
    test: `const has = typeof total === "number";
check(has && total === price * quantity, "Create a constant called total that equals price * quantity.");
if (has) {
  check(output.trim() === "Total: " + total, "Print exactly: Total: " + total);
}`,
  },
  {
    id: "js-functions", module: "javascript", language: "javascript", title: "Reusable steps: functions", summary: "Package steps into a function you can use again.",
    body: [
      "A function is a named set of steps you can reuse. The keyword function starts one, the lines in curly braces are its body, and return sends a result back.",
      "Anything you put in the brackets after the name is an input the function receives.",
      "To round to 2 decimal places, multiply by 100, use Math.round, then divide by 100.",
    ],
    example: "function double(n) {\n  return n * 2;\n}\n\nconsole.log(double(21)); // 42",
    task: "Write a function kesToUsd(kes) that converts Kenyan shillings to US dollars using this example rate: 130 shillings = 1 dollar. Round the answer to 2 decimal places.",
    hint: "Divide kes by 130, then use Math.round(value * 100) / 100. Use return, not console.log.",
    starter: "function kesToUsd(kes) {\n  // your code here\n}\n",
    test: `check(typeof kesToUsd === "function", "Define a function called kesToUsd.");
if (typeof kesToUsd === "function") {
  [[1300, 10], [650, 5], [0, 0], [100, 0.77]].forEach(function (c) {
    check(kesToUsd(c[0]) === c[1], "kesToUsd(" + c[0] + ") should return " + c[1]);
  });
}`,
  },
  {
    id: "js-decisions", module: "javascript", language: "javascript", title: "Making decisions", summary: "Use if, else if and else so a program can choose.",
    body: [
      "if lets your program choose what to do. Conditions use > , < , >= , <= , === (equal) and !== (not equal).",
      "else if adds more choices, and else catches everything left over. JavaScript checks them in order and runs the first one that is true.",
      "Curly braces group the steps that belong to each choice.",
    ],
    example: 'const temperature = 31;\nif (temperature > 30) {\n  console.log("Hot");\n} else if (temperature > 20) {\n  console.log("Warm");\n} else {\n  console.log("Cool");\n}',
    task: 'Write a function grade(score) that returns "A" for 80 or more, "B" for 60 to 79, and "C" for anything below 60.',
    hint: "Check the highest case first: if (score >= 80), then else if (score >= 60), then else. Use return in each.",
    starter: "function grade(score) {\n  // your code here\n}\n",
    test: `check(typeof grade === "function", "Define a function called grade.");
if (typeof grade === "function") {
  [[95, "A"], [80, "A"], [79, "B"], [60, "B"], [59, "C"], [0, "C"]].forEach(function (c) {
    check(grade(c[0]) === c[1], 'grade(' + c[0] + ') should return "' + c[1] + '"');
  });
}`,
  },
  {
    id: "js-loops", module: "javascript", language: "javascript", title: "Repeating work: loops", summary: "Let the computer repeat steps for you.",
    body: [
      "An array holds many values, written in square brackets: [4, 8, 15]. numbers.length tells you how many items there are.",
      "A for...of loop repeats its steps once for each item in an array.",
      "Loops are how programs do repetitive work for you, which is the heart of automation.",
    ],
    example: "let total = 0;\nfor (const n of [4, 8, 15]) {\n  total = total + n;\n}\nconsole.log(total); // 27",
    task: "Write a function average(numbers) that returns the average of an array of numbers. Use a loop to add them up, then divide by how many there are. If the array is empty, return 0.",
    hint: "Handle the empty array first. Then start let total = 0, loop with for (const n of numbers), and return total / numbers.length.",
    starter: "function average(numbers) {\n  // your code here\n}\n",
    test: `check(typeof average === "function", "Define a function called average.");
if (typeof average === "function") {
  [[[2, 4, 6], 4], [[10], 10], [[1, 2], 1.5], [[], 0]].forEach(function (c) {
    check(average(c[0]) === c[1], "average(" + JSON.stringify(c[0]) + ") should return " + c[1]);
  });
}`,
  },
  {
    id: "ai-first-call", module: "ai-service", async: true, title: "Your first AI call", summary: "Send a prompt to an AI service and use its reply.",
    body: [
      "An AI service is a model run by another company. Your code sends it a prompt, which is plain text, and it sends back a reply. You use the AI without running it yourself, which is why it is called a service.",
      "In these lessons, ask_ai(prompt) sends your prompt to a real AI model and returns its reply as text. The call takes time, so you use await, and a function that uses await must be written with async def.",
      "Press Run to run your code with the real AI. The last line of the starter code calls your function, so once you have written it, Run shows the AI's answer. Run needs internet and counts toward your daily limit. Press Check my answer to test your code with a pretend AI instead, so it is checked instantly and uses none of your limit.",
    ],
    example: 'reply = await ask_ai("In one sentence, what is a variable?")\nprint(reply)\n\nasync def shout(text):\n    reply = await ask_ai("Say hello to " + text)\n    return reply.upper()',
    task: "Write an async function summarize(text) that asks the AI for a one-sentence summary of text and returns the reply with extra spaces removed. Your prompt must include the text itself, and you should call ask_ai once.",
    hint: 'Build a prompt such as "Summarize this in one sentence: " + text, then reply = await ask_ai(prompt) and return reply.strip().',
    starter: "async def summarize(text):\n    # your code here\n    pass\n\n# Press Run to try your function with the real AI:\nprint(await summarize(\"Maize prices rose sharply in March because of a poor harvest.\"))\n",
    test: `import inspect
f = ns.get("summarize")
check(callable(f), "Define an async function called summarize.")
if callable(f):
    check(inspect.iscoroutinefunction(f), "Write it with async def, because it uses await.")
if callable(f) and inspect.iscoroutinefunction(f):
    calls = []
    async def fake(prompt):
        calls.append(prompt)
        return "   Maize prices rose in March.   "
    ns["ask_ai"] = fake
    text = "Maize prices rose sharply in March because of a poor harvest."
    got = await f(text)
    check(got == "Maize prices rose in March.", "summarize should return the AI's reply with extra spaces removed")
    check(len(calls) == 1, "Call ask_ai exactly once")
    check(any(text in c for c in calls), "Your prompt must include the text to summarize")`,
  },
  {
    id: "ai-prompts", module: "ai-service", title: "Writing a clear prompt", summary: "Give the AI a clear task, the text, and a limit.",
    body: [
      "The quality of the reply depends on the prompt. A good prompt states the task first, then gives the text to work on, then sets limits such as the length.",
      "Vague prompts get vague answers. \"Translate to Swahili\" followed by the text, and \"Answer in at most 20 words\", leaves the AI little room to guess.",
      "Building prompts in a function means you can reuse them with different texts, and test them.",
    ],
    example: 'def build_prompt(task, text):\n    return task + "\\n\\nText:\\n" + text\n\nprint(build_prompt("List the main idea", "Rain came late this year."))',
    task: "Write a function build_prompt(task, text, max_words) that returns a prompt string. It must put the task first, then the text, and tell the AI to answer in at most max_words words (for example: Answer in at most 20 words.).",
    hint: 'Join three parts with new lines: the task, "Text: " + text, and "Answer in at most " + str(max_words) + " words."',
    starter: "def build_prompt(task, text, max_words):\n    # your code here\n    pass\n",
    test: `f = ns.get("build_prompt")
check(callable(f), "Define a function called build_prompt.")
if callable(f):
    p = f("Translate to Swahili", "Good morning", 20)
    check(isinstance(p, str), "build_prompt should return a string")
    if isinstance(p, str):
        check("Translate to Swahili" in p, "The prompt must include the task")
        check("Good morning" in p, "The prompt must include the text")
        check("20" in p and "word" in p.lower(), "Tell the AI the maximum length, for example: Answer in at most 20 words.")
        if "Translate to Swahili" in p and "Good morning" in p:
            check(p.index("Translate to Swahili") < p.index("Good morning"), "Put the task before the text")`,
  },
  {
    id: "ai-parse", module: "ai-service", title: "Reading structured replies", summary: "Pull JSON out of an AI reply, even when it is wrapped in extra text.",
    body: [
      "When your program needs the AI's answer as data, you ask for JSON. The reply is still text, and models sometimes add words around the JSON or wrap it in a code block.",
      "Your code should find the JSON, convert it with json.loads, and never crash if the reply is not valid. That means catching the error and returning None.",
      "The text.find(\"{\") and text.rfind(\"}\") methods give the positions of the first opening brace and the last closing brace.",
    ],
    example: 'import json\n\ntext = \'Sure! {"mood": "happy"} Hope that helps.\'\nstart = text.find("{")\nend = text.rfind("}")\nprint(json.loads(text[start:end + 1]))   # {\'mood\': \'happy\'}',
    task: "Write a function parse_reply(reply) that finds the JSON object inside an AI reply and returns it as a dictionary. If there is no JSON object, or it is not valid JSON, return None.",
    hint: "Find the first { and the last }. If either is missing, return None. Then try json.loads on the text between them inside try and except ValueError.",
    starter: "import json\n\ndef parse_reply(reply):\n    # your code here\n    pass\n",
    test: `f = ns.get("parse_reply")
check(callable(f), "Define a function called parse_reply.")
if callable(f):
    fence = chr(96) * 3
    wrapped = "Sure! Here you go:" + chr(10) + fence + "json" + chr(10) + '{"sentiment": "negative", "score": 2}' + chr(10) + fence
    check(f('{"sentiment": "positive"}') == {"sentiment": "positive"}, "A plain JSON reply should become a dictionary")
    check(f(wrapped) == {"sentiment": "negative", "score": 2}, "It should find JSON inside extra text and code blocks")
    check(f("I cannot help with that.") is None, "A reply with no JSON should return None")
    check(f('{"broken": ') is None, "Invalid JSON should return None, not crash")`,
  },
  {
    id: "ai-retry", module: "ai-service", async: true, title: "When the service fails", summary: "Retry a failed call, then fall back politely.",
    body: [
      "Services fail: the network drops, the service is busy, or you reach a limit. Real programs expect this and handle it.",
      "A common pattern is to try again a few times, then give a friendly fallback message instead of crashing. In Python, try and except catch the error so the loop can continue.",
      "To test code that depends on a service, tests replace ask_ai with a pretend one that fails on purpose. Your Check button does exactly that.",
    ],
    example: 'async def ask_twice(prompt):\n    for attempt in range(2):\n        try:\n            return await ask_ai(prompt)\n        except Exception:\n            print("Attempt", attempt + 1, "failed")\n    return "Sorry, try again later."',
    task: 'Write an async function safe_ask(prompt, tries=3) that calls ask_ai(prompt). If the call raises an error, try again, up to tries attempts in total. Return the first successful reply. If every attempt fails, return exactly: The AI is not available right now.',
    hint: "Loop tries times. Inside, try: return await ask_ai(prompt), and except Exception: continue the loop. After the loop, return the fallback message.",
    starter: "async def safe_ask(prompt, tries=3):\n    # your code here\n    pass\n",
    test: `import inspect
f = ns.get("safe_ask")
check(callable(f), "Define an async function called safe_ask.")
if callable(f):
    check(inspect.iscoroutinefunction(f), "Write it with async def, because it uses await.")
if callable(f) and inspect.iscoroutinefunction(f):
    state = {"n": 0}
    async def flaky(prompt):
        state["n"] += 1
        if state["n"] < 3:
            raise RuntimeError("busy")
        return "hello"
    ns["ask_ai"] = flaky
    got = await f("hi")
    check(got == "hello", "After two failures and a success, return the reply: hello")
    check(state["n"] == 3, "It should have tried 3 times in total")
    state["n"] = 0
    async def down(prompt):
        state["n"] += 1
        raise RuntimeError("down")
    ns["ask_ai"] = down
    got = await f("hi", 2)
    check(got == "The AI is not available right now.", "When every attempt fails, return exactly: The AI is not available right now.")
    check(state["n"] == 2, "With tries=2 it should try exactly 2 times")
    state["n"] = 0
    async def fine(prompt):
        state["n"] += 1
        return "ok"
    ns["ask_ai"] = fine
    check(await f("hi") == "ok" and state["n"] == 1, "If the first call works, do not call again")`,
  },
];
