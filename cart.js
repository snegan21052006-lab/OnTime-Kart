let count = 0;
const cartBtn = document.querySelector("header button");
const buyBtns = document.querySelectorAll(".card button");
const slot = document.querySelector("#slot");
const message = document.querySelector("#message");

buyBtns.forEach(function (btn) {
    btn.addEventListener("click", function () {
        if (slot.value === "") {
            alert("Please select a delivery slot first");
            return;
        }
        count = count + 1;
        cartBtn.textContent = "Cart (" + count + ")";
    });
});

slot.addEventListener("change", function () {
    message.textContent = "Delivery slot: " + slot.value;
});
