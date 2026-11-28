# Python quick reference
Qimuro Academy Pro

## Output and variables
    print("Hello")
    name = "Amina"
    print(f"Hello, {name}")      # f-strings put variables inside text

## Numbers
    + - * /       add, subtract, multiply, divide
    //            divide and drop the decimals (7 // 2 is 3)
    %             remainder (7 % 2 is 1)
    **            power (2 ** 3 is 8)
    round(3.14159, 2)    # 3.14
    int("5")  float("2.5")  str(7)

## Decisions
    if score >= 80:
        grade = "A"
    elif score >= 60:
        grade = "B"
    else:
        grade = "C"
Comparisons: > < >= <= == !=

## Loops
    for item in items:
        print(item)
    for i in range(5):       # 0, 1, 2, 3, 4
        print(i)
    while condition:
        ...

## Lists
    items = [4, 8, 15]
    items.append(23)
    items[0]        # first item
    len(items)  sum(items)  max(items)  sorted(items)

## Dictionaries
    farm = {"name": "Wanjiru", "acres": 3}
    farm["acres"]                    # 3
    farm.get("crop", "unknown")      # safe lookup with a default
    farm["crop"] = "maize"           # add or change a value
    for key, value in farm.items():
        print(key, value)

## Functions
    def double(n):
        return n * 2

## Text
    s.strip()  s.lower()  s.upper()  s.title()
    s.replace("a", "b")
    s.split(",")           # text to list
    ", ".join(items)       # list to text

## CSV and JSON
    import csv, io, json
    rows = list(csv.DictReader(io.StringIO(text)))   # CSV text to a list of dictionaries
    data = json.loads(text)                          # JSON text to Python
    text = json.dumps(data)                          # Python to JSON text

## Common errors
    SyntaxError        a typo, or a missing colon or bracket
    NameError          a name that was never defined, or is misspelled
    IndentationError   lines that are not lined up
    TypeError          the wrong kind of value, like "5" + 5
    KeyError           a dictionary key that is not there
