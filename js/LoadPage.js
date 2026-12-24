document.getElementById("loadButton").addEventListener("click", function () {
    setVisible('body', true);
    setVisible('#loading', false);
});

document.getElementById("loadButton").addEventListener("touchstart", function () {
    setVisible('body', true);
    setVisible('#loading', false);
});

function setVisible(selector, visible) {
    document.querySelector(selector).style.display = visible ? 'block' : 'none';
}
