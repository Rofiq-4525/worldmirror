import {Button} from '../../components/Controls'
import {Icon} from './Icon'
import {Avatar,Follow,Lines,useCommunity} from './shared'
import {toggle,type Post} from './model'

export function PostCard({item,profile=false,full=false}:{item:Post,profile?:boolean,full?:boolean}) {
  const {route,data,author,read,topic,save,open,share} = useCommunity()
  const {id,title,body,author:a} = item
  const [name,badge] = route.cmPeople[a]
  const liked = data.likes.includes(id)
  const saved = data.saved.includes(id)
  const count = data.comments[id]?.length
  const content = <div lang="bn">
    {title && <h2><Lines text={title} /></h2>}
    <p><Lines text={title && !full ? body.split('\n')[0] : body} /></p>
  </div>
  return <article className="cmCard" data-id={id}>
    <header>{!profile && <>
      <Button className="cmAuthor" data-author={a} onClick={()=>author(a)}>
        <Avatar id={a} /><span><b>{a===3 ? data.profile?.name || name : name}</b>
          {badge && <small>{badge}</small>}</span>
      </Button>
      <Follow id={a} />
    </>}</header>
    <Button className="cmTag" data-topic={item.topic} onClick={()=>topic(item.topic)}>
      {route.cmTopics[item.topic]}
    </Button>
    {full ? content : <Button className="cmRead" data-act="read" onClick={()=>read(id)}>
      {content}{title && <span>Read article →</span>}
    </Button>}
    {route.guest&&full&&data.comments[id]?.map((text,i)=>
      <p key={i}><b>{route.service?.labels[id]?.[i]??'Member'}</b><br/><Lines text={text}/></p>)}
    <footer>
      <Button data-act="like" aria-pressed={liked} onClick={()=>save({likes:toggle(data.likes,id)})}>
        <Icon name="like" on={liked} />{liked?'Liked':'Like'}
      </Button>
      <Button data-act="comment" onClick={()=>open({kind:'comments',id})}>
        <Icon name="comment" />Comment{count?' '+count:''}
      </Button>
      <Button data-act="share" onClick={()=>share(item)}><Icon name="share" />Share</Button>
      <Button data-act="save" aria-pressed={saved} onClick={()=>save({saved:toggle(data.saved,id)})}>
        <Icon name="save" on={saved} />{saved?'Saved':'Save'}
      </Button>
    </footer>
  </article>
}
