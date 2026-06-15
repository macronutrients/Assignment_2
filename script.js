const expenseForm = document.querySelector("#expense-form");
const descriptionInput = document.querySelector("#description");
const amountInput = document.querySelector("#amount");
const categoryInput = document.querySelector("#category");
const dateInput = document.querySelector("#date");
const formError = document.querySelector("#form-error");

const filterCategoryInput = document.querySelector("#filter-category");
const sortOptionInput = document.querySelector("#sort-option");
const overallTotal = document.querySelector("#overall-total");
const convertedTotal = document.querySelector("#converted-total");
const conversionError = document.querySelector("#conversion-error");
const expenseCount = document.querySelector("#expense-count");

const categoryTotals = document.querySelector("#category-totals");
const expenseList = document.querySelector("#expense-list");
const expenseTable = document.querySelector("#expense-table");
const emptyMessage = document.querySelector("#empty-message");
const convertButton = document.querySelector("#convert-button");
//this section creates variables for all of the information that we might need so that we may easily access them later
let expenses = [];//this is the actual array where the expense objects will be stored

function gTodayDate(){//this is the function responsible for getting the realtime date with dynamic memory
    const today = new Date();
    return today.toISOString().split("T")[0];
}

dateInput.value = gTodayDate();

function saveExpenses(){// here we create a function to actively save our inputs into the localStorage. so we can see it again on refresh
    localStorage.setItem("expenses", JSON.stringify(expenses));
}

function LExpenses(){ //now were actually loading the saved item so we can actually see it
    const savedExpenses = localStorage.getItem("expenses");

    if(savedExpenses === null){ //base case just check if it has anything to begin with
        expenses = [];
        return;
    }

    try{
        expenses = JSON.parse(savedExpenses);
    }catch{
        expenses = []; // if try doesn't work then make it empty again.
    }
}

async function fetchEurRate(){//here is where the conversion happens at least where we get the rate
    const response = await fetch("https://open.er-api.com/v6/latest/USD"); // we use this site to get the realtime rate of the euro
    if(!response.ok){//if unable to retreive the data communicate that
        throw new Error("Exchange-rate request failed.");
    }

    const data = await response.json(); // waiting for the rate

    if(!data.rates || !data.rates.EUR){ 
        throw new Error("EUR rate was not found."); //error message for failure to retrieve
    }

    return data.rates.EUR;
}

function formatCurr(amount){ // here were just returning the usd amount
    return amount.toLocaleString("en-US", {
        style: "currency", currency: "USD"
    });
}

function formatEuro(amount){ //now here we are returning the Euro amount of course if the translate works
    return amount.toLocaleString("en-US", {
        style: "currency", currency: "EUR"
    });
}

function validForm(description, amount, date){//lets make sure the user is using the form correctly
if (description === "") { //description cannot be empty
    return "Description cannot be empty.";
}
if(Number.isNaN(amount) || amount <=0){ //can not be negative or 0
    return "amount must be greater than 0.";
}
if(date ===""){
    return "date is required."; // you need to include a date
}
return "";
}

function getFilteredExpenses(){//now were going to make sure that the filter feature works
    const selectedCategory = filterCategoryInput.value;//said value that were looking at in the filter

    if(selectedCategory === "All"){ //base case if we want all of the categories then just return all of the expenses
        return expenses;
    }

    return expenses.filter(function(expense){//where we actually filter to the category that was selected
        return expense.category === selectedCategory;
    });
}

function getSortedExpenses(expensesToSort){ //this functions sorts our values in order for example lowest to greatest, or newest to oldest
    const sortOption = sortOptionInput.value;
    const expensesCopy = [...expensesToSort]; // do this for the copy of the data don't play wit the original

    expensesCopy.sort(function(a,b){// sort function according to the type of ordering were looking for
        if(sortOption === "date-desc"){
            return new Date(b.date) - new Date(a.date);
        }
        if(sortOption === "date-asc"){
            return new Date(a.date) - new Date(b.date);
        }
        if(sortOption === "amount-desc"){
            return b.amount -a.amount;
        }
        if(sortOption === "amount-asc"){
            return a.amount - b.amount;
        }
        return 0;
    });
    return expensesCopy;
}

function calculateOveralTotal(expensesToTotal){ //getting the overalltotal of all of the expenses that were added
    return expensesToTotal.reduce(function(total,expense){
        return total + expense.amount;
    }, 0);

}

function calculateCatTotals(expensesToTotal){ //now this goes into a smaller section and only calculates the total for the given category.
    return expensesToTotal.reduce(function(totals, expense){
        if(totals[expense.category] === undefined) {// base case for an invalid category
            totals[expense.category]=0;
        }
        totals[expense.category]+= expense.amount; //calculation for the actual category
        return totals;
    }, {});
}

function getVisibleExpenses(){// this functions gets the actual visible expenses that we want not the ones that are in the background being calcuated
    const filteredExpenses = getFilteredExpenses();
    return getSortedExpenses(filteredExpenses);
}

function clearConvMessages() { //this is the function that deals with clearing messages before the conversion to euro
    convertedTotal.textContent = "";
    conversionError.textContent = "";
}

function renderTot(expensesToShow){ // this section gives you the totals such as the total total and category totals
    const total = calculateOveralTotal(expensesToShow);
    const totalsByCategory = calculateCatTotals(expensesToShow);

    overallTotal.textContent = formatCurr(total);
    expenseCount.textContent = expensesToShow.length;
    categoryTotals.innerHTML = "";

    const categoryNames = Object.keys(totalsByCategory);

    if(categoryNames.length ===0){ //base case for if their is nothing we get a message
        const listItem = document.createElement("li");
        listItem.textContent = "No category totals yet.";
        categoryTotals.appendChild(listItem);
        return;
    }
    categoryNames.forEach(function(category){
        const listItem = document.createElement("li"); // gets tje actual value for each category
        listItem.textContent = category + ": " + formatCurr(totalsByCategory[category]);
        categoryTotals.appendChild(listItem);
    });
}

function renderExpenses(expensesToShow){//out with the old in the with the new this section clears old data and creates the expenses section of the page
    expenseList.innerHTML = ""; // clearing old table

    if(expensesToShow.length === 0){ //checking base/boring case nothing their
        expenseTable.style.display = "none";

        if(expenses.length === 0){ // another boring case
            emptyMessage.textContent = "No expenses yet. Add one.";
        } else{emptyMessage.textContent = "No expenses match the selected category.";}
        emptyMessage.style.display = "block";
        return;
    }
    emptyMessage.style.display="none";
    expenseTable.style.display="table";

    expensesToShow.forEach(function(expense){ //this section creates the visible table looping through each visible expense for a table, then the description, then the name...
        const row = document.createElement("tr");

        const descriptionCell = document.createElement("td");
        descriptionCell.textContent = expense.description;

        const amountCell = document.createElement("td");
        amountCell.textContent = formatCurr(expense.amount);

        const categoryCell = document.createElement("td");
        categoryCell.textContent = expense.category;

        const dateCell = document.createElement("td");
        dateCell.textContent = expense.date;

        const actionCell = document.createElement("td");
        const deleteButton = document.createElement("button");

        deleteButton.textContent = "Delete";
        deleteButton.classList.add("delete-button");
        deleteButton.dataset.id = expense.id;

        actionCell.appendChild(deleteButton); // puts the delete button in here
//description amount an information
        row.appendChild(descriptionCell);
        row.appendChild(amountCell);
        row.appendChild(categoryCell);
        row.appendChild(dateCell);
        row.appendChild(actionCell);

        expenseList.appendChild(row);
    }); 
}
function render(){ //after filtering and sorting these are the expenses
    const visibleExpenses = getVisibleExpenses();

    renderTot(visibleExpenses); 
    renderExpenses(visibleExpenses);
}

expenseForm.addEventListener("submit", function(event) {//this is for when the user clicks the button makes the button usable and submits the form
    event.preventDefault();//stops the page from refreshing when submission is taken place

    const description = descriptionInput.value. trim(); // goes through the list of information again makes sure their is not error
    const amount = Number(amountInput.value);
    const category = categoryInput.value;
    const date = dateInput.value;
    const errormessage = validForm(description, amount, date);

    if(errormessage !== "") { // if their was an error message
        formError.textContent = errormessage;
        return;
    }

    formError.textContent = ""; //clears message if not needed
//here we create a new expense object with all of its information
    const newExpense = {
        id: Date.now(),
        description: description,
        amount: amount, category: category, date: date};
        expenses.push(newExpense);

        saveExpenses(); //save it into localstorage

        expenseForm.reset(); //going back to default clearings and date back to current
        dateInput.value = gTodayDate();

        clearConvMessages();
        render();
});

expenseList.addEventListener("click", function(event){ // this is the deletebutton and takes the necassary steps to remove the correct item that was deleted
    if(!event.target.classList.contains("delete-button")){
        return;
    }
    const expenseId = Number( event. target.dataset.id);

    expenses = expenses. filter(function(expense){
        return expense.id !== expenseId;
});
saveExpenses(); //saving info but clearing the rest
clearConvMessages();
render();
});

filterCategoryInput.addEventListener("change", function() { //clears old messages for potential change in total value
    clearConvMessages();
    render();
});

sortOptionInput.addEventListener("change", function(){ //updates pages based on the selected sorting filter render function
    render();
});

convertButton.addEventListener("click", async function(){ //bunch of fancy button clicking operations changing the buttons availablity color
    convertButton.disabled = true;
    convertButton.textContent = "Converting...";
    convertedTotal.textContent = "";
    conversionError.textContent = "";

    try{//attempts to show the convereted Eurorate from usd
        const EURrate = await fetchEurRate(); 
        const visibleExpenses= getVisibleExpenses();
        const USDtotal = calculateOveralTotal(visibleExpenses);
        const EURtotal = USDtotal* EURrate;

        convertedTotal.textContent = "EUR Total: " + formatEuro(EURtotal);}
        catch{
            conversionError.textContent = "Could not convert the total. Please try again."; //throws an error if conversion could not be complete
        }
            finally{ //turn that button back on the conversion button of currency
                convertButton.disabled = false;
                convertButton.textContent = "Convert to EUR";
            }
        
    });

    LExpenses();//lets load our saved information
    render();//what should be displayed instead of default because of said operations
    