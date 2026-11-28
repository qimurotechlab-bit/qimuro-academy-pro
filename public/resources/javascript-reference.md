# JavaScript quick reference
Qimuro Academy Pro

## Output and variables
    const name = "Amina";        // cannot be changed
    let count = 0;               // can be changed
    console.log("Hello,", name);
    console.log(`Hello, ${name}`);   // template literal (backticks)

## Numbers
    + - * /     add, subtract, multiply, divide
    %           remainder (7 % 2 is 1)
    **          power (2 ** 3 is 8)
    Math.round(2.6)                  // 3
    Math.round(value * 100) / 100    // round to 2 decimal places
    Number("5")  String(7)

## Decisions
    if (score >= 80) {
      grade = "A";
    } else if (score >= 60) {
      grade = "B";
    } else {
      grade = "C";
    }
Comparisons: > < >= <= === !==

## Loops
    for (const item of items) {
      console.log(item);
    }
    for (let i = 0; i < 5; i++) {   // 0, 1, 2, 3, 4
      console.log(i);
    }
    while (condition) { ... }

## Arrays
    const items = [4, 8, 15];
    items.push(23);
    items[0]            // first item
    items.length

## Objects
    const farm = { name: "Wanjiru", acres: 3 };
    farm.acres          // 3
    farm.crop = "maize";
    for (const [key, value] of Object.entries(farm)) {
      console.log(key, value);
    }

## Functions
    function double(n) {
      return n * 2;
    }
    const triple = (n) => n * 3;    // arrow function

## Text
    s.trim()  s.toLowerCase()  s.toUpperCase()
    s.replace("a", "b")
    s.split(",")           // text to array
    items.join(", ")       // array to text

## JSON
    const data = JSON.parse(text);      // JSON text to JavaScript
    const text = JSON.stringify(data);  // JavaScript to JSON text

## Common errors
    SyntaxError      a typo, or a missing bracket or brace
    ReferenceError   a name that was never defined, or is misspelled
    TypeError        using a value the wrong way, like calling something that is not a function
