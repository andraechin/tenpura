let fruits = ["apple", "banana", "cherry", "date", "elderberry"];
fruits.push("fig"); // adds "fig" to the end of the array
fruits.unshift("grape"); // adds "grape" to the beginning of the array
// Accessing elements in an array
console.log(fruits[0]); // prints "grape"
console.log(fruits[2]); // prints "banana"
console.log(fruits[fruits.length - 1]); // prints "fig", accesses the last element in the array

for (let fruit of fruits) {
    console.log(fruit); // prints each fruit in the array
}
 
let styles = ["Jazz", "Blues"];
styles.push("Rock-n-Roll");
styles[Math.floor((styles.length - 1) / 2)] = "Classics"; // replaces the middle element with "Classics" Math.floor is used to round down the index to the nearest integer
console.log(styles.shift()); // removes the first element and prints it
styles.unshift("Rap", "Reggae");

function sumInput() {
    let numbers = [];   
    let sum = 0;
    while (true) {
        let number = prompt("Enter a number:", 0); // prompts the user to enter a number and adds it to the numbers array
        if (number === null || number === "" || !isFinite(number)) break; // breaks the loop if the user cancels, enters an empty string, or enters a non-numeric value
        numbers.push(+number); // converts the input to a number and adds it to the numbers array
        sum += +number; // adds the input to the sum variable
    }
    return sum; // returns the sum of all inputs
}

function camelize(str) {
    return str
        .split('-') // splits the string into an array of substrings using '-' as the delimiter
        .map((word, index) => index === 0 ? word : word[0].toUpperCase() + word.slice(1)) // capitalizes the first letter of each word except the first one
        .join(''); // joins the array back into a string without any delimiters
}

let arr = ["E", "G", "G", "T", "A", "R", "T"];
let sliced = arr.slice(-4); // returns a new array containing the last 4 elements of arr
console.log(sliced); // prints ["T", "A", "R", "T"]

let john = { name: "John", age: 25 };
let pete = { name: "Pete", age: 30 };
let mary = { name: "Mary", age: 28 };

let users = [ john, pete, mary ];

let names = users.map(user => user.name); // creates a new array containing the names of all users
console.log(names); // prints ["John", "Pete", "Mary"]

function unique(arr) {
    let set = new Set(arr); // creates a new Set object from the array, which automatically removes duplicates
    return Array.from(set); // converts the Set back into an array and returns it
   // return Array.from(new Set(arr)); // alternative one-liner to achieve the same result
}

let values = ["Hare", "Krishna", "Hare", "Krishna", "Krishna", "Krishna", "Hare", "Hare", ":-O"];
console.log(unique(values)); // prints ["Hare", "Krishna", ":-O"]

let arr2 = ["nap", "teachers", "cheaters", "PAN", "ear", "era", "hectares"];
function aclean(arr2) {
    let map = new Map();
    for (let word of arr2) {
        let sorted = word.toLowerCase().split('').sort().join(''); // sorts the letters of the word in alphabetical order
        map.set(sorted, word); // uses the sorted letters as the key and the original word as the value
    }
    return Array.from(map.values()); // returns an array of the unique words (the values of the map)
}

let map = new Map();
map.set("name", "John");
let keys = Array.from(map.keys()); // creates an array of the keys in the map
keys.push("more");

import { person } from './objects.js'; // imports the person object from the objects.js file

console.log(person.name); // prints "Andrae"

let keys2 = Array.from(person.keys()); // creates an array of the keys in the person object
keys2.push("hobby"); // adds "hobby" to the end of the keys2 array
person.hobby = "cooking"; // adds a new property "hobby" to the person object with the value "cooking"

console.log({ person, keys2 }); // prints the person object and the keys2 array
