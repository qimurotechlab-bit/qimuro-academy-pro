export type Lesson = {
  id: string; title: string; summary: string;
  body: string[]; example: string; task: string; hint: string;
  starter: string; test: string; // test is Python; it sees `ns` (your code's variables), `output` (what it printed) and check(cond, message)
};

export const lessons: Lesson[] = [
  {
    id: "hello-python", title: "Hello, Python", summary: "Variables and print: store a value and show it.",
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
    id: "numbers", title: "Numbers and calculations", summary: "Let Python do the arithmetic for you.",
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
    id: "functions", title: "Reusable steps: functions", summary: "Package steps into a function you can use again.",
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
    id: "decisions", title: "Making decisions", summary: "Use if, elif and else so a program can choose.",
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
    id: "loops", title: "Repeating work: loops", summary: "Let the computer repeat steps for you.",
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
];
