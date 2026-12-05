importScripts('model.js?v=11');

self.onmessage = ({ data: { assumptions, overrides, options } }) => {
 try {
   self.postMessage({ result: maximizePersonal(assumptions, overrides, options) });
 } catch (error) {
   self.postMessage({ error: error.message });
 }
};
