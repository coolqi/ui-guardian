// Type-checked snippets, not loaded into the local-only playground.
import {Button,Checkbox,Col,Flex,InputNumber,Modal,Radio,Row,Typography} from 'antd'
import {Modal as LocalModal} from '@ui-guardian/demo-ui'
export function AntExamples({save,cancel}:{save:()=>void;cancel:()=>void}){
 return <Modal open title="Edit" onOk={save} onCancel={cancel}>
  <Flex vertical gap={12}>
   <Typography.Text type="secondary">Options</Typography.Text>
   <Radio.Group options={['Small','Large']}/>
   <Checkbox.Group options={['Milk','Sugar']}/>
   <Row gutter={8}><Col span={12}><Button>First</Button></Col><Col span={12}><Button>Second</Button></Col></Row>
   <InputNumber step={0.25} precision={2} min={0}/>
  </Flex>
 </Modal>
}
export function MixedExample({save,cancel}:{save:()=>void;cancel:()=>void}){
 return <LocalModal open title="Weight" onConfirm={save} onCancel={cancel}>
 <InputNumber aria-label="Weight in kg" min={0.25} step={0.25} precision={2}/>
 </LocalModal>
}
