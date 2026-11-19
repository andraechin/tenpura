async function loadJson(url) {
    try {
        let response = await fetch(url);
        if (response.status == 200) {
            let json = await response.json();
            return json;
        } else {
            throw new Error(response.status);
        }
    } catch (error) {
        console.error('Error loading JSON:', error);
        throw error;
    }
}

loadJson('https://jsonplaceholder.typicode.com/todos/1');