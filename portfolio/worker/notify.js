// The visitor controls only the plain-text body and reply address.
export async function sendCopy(mailer,recipient,{email,message,updated}) {
  if(!mailer||!recipient)return 'off';
  try{
    await mailer.send({
      from:'contact@notify.helloankit.tech',
      to:recipient,
      replyTo:email,
      subject:'New contact message from helloankit.tech',
      text:[
        'Contact form submission from '+email,
        'Received '+updated,
        '',
        message,
        '',
        'Open the private inbox at https://helloankit.tech/admin/#inbox'
      ].join('\n')
    });
    return 'accepted';
  }catch{
    // Never log visitor data, the recipient or the provider's response.
    console.warn('Contact email copy failed. The inbox has the original.');
    return 'failed';
  }
}
